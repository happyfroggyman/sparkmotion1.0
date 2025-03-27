
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';

const loginFormSchema = z.object({
  email: z.string().email({ message: 'Please enter a valid email address' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters' }),
});

const signupFormSchema = z.object({
  email: z.string().email({ message: 'Please enter a valid email address' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters' }),
  first_name: z.string().min(1, { message: 'First name is required' }),
  last_name: z.string().min(1, { message: 'Last name is required' }),
  gym_name: z.string().min(3, { message: 'Gym name must be at least 3 characters' }),
});

type LoginFormValues = z.infer<typeof loginFormSchema>;
type SignupFormValues = z.infer<typeof signupFormSchema>;

const AdminAuth = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'login' | 'signup'>('login');
  const navigate = useNavigate();
  const { toast } = useToast();

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: '', password: '' },
  });

  const signupForm = useForm<SignupFormValues>({
    resolver: zodResolver(signupFormSchema),
    defaultValues: { email: '', password: '', first_name: '', last_name: '', gym_name: '' },
  });

  const handleLogin = async (values: LoginFormValues) => {
    setIsLoading(true);
    try {
      console.log("Starting login process...");
      const { error } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });
      
      if (error) {
        console.error("Login error:", error);
        throw error;
      }

      console.log("Login successful, checking user role...");
      const { data: { session } } = await supabase.auth.getSession();
      const userRole = session?.user?.user_metadata?.role;
      
      if (userRole !== 'admin') {
        console.log("User is not an admin, signing out...");
        await supabase.auth.signOut();
        throw new Error('You do not have admin permissions. Please use the appropriate login page.');
      }

      console.log("Admin role verified, redirecting to dashboard...");
      toast({ title: 'Login successful', description: 'Redirecting to dashboard...' });
      navigate('/dashboard');
    } catch (error: any) {
      console.error("Login process failed:", error);
      toast({ title: 'Login failed', description: error.message, variant: 'destructive' });
    } finally {
      setIsLoading(false);
      console.log("Login process completed");
    }
  };

  const checkUserExists = async (email: string): Promise<boolean> => {
    try {
      const { data, error } = await supabase.from('users').select('id').eq('email', email).single();
      
      if (error && error.code !== 'PGRST116') { // PGRST116 is "No rows returned"
        console.error("Error checking if user exists:", error);
        return false;
      }
      
      return !!data;
    } catch (error) {
      console.error("Error in checkUserExists:", error);
      return false;
    }
  };

  const handleSignup = async (values: SignupFormValues) => {
    console.log("handleSignup called with values:", values);
    setIsLoading(true);
    
    try {
      console.log("Checking if user already exists...");
      const userExists = await checkUserExists(values.email);
      
      if (userExists) {
        throw new Error("An account with this email already exists. Please use login instead.");
      }
      
      console.log("Starting signup process...");
      
      // First create the auth user
      console.log("Creating auth user...");
      const { data: authData, error: authError } = await Promise.race([
        supabase.auth.signUp({
          email: values.email,
          password: values.password,
          options: {
            data: {
              first_name: values.first_name,
              last_name: values.last_name,
              role: 'admin'
            }
          },
        }),
        new Promise<never>((_, reject) => 
          setTimeout(() => reject(new Error("Auth signup timed out after 10 seconds")), 10000)
        )
      ]);
      
      if (authError) {
        console.error("Auth error details:", authError);
        throw authError;
      }
      
      if (!authData?.user) {
        throw new Error("Failed to create user account");
      }

      console.log("User created successfully with ID:", authData.user.id);
      
      // Now call the edge function to create the gym and update the user
      console.log("Calling edge function to create gym...");
      const { data: gymData, error: functionError } = await Promise.race([
        supabase.functions.invoke('create_gym_on_admin_signup', {
          body: { 
            user_id: authData.user.id, 
            email: values.email,
            first_name: values.first_name,
            last_name: values.last_name,
            gym_name: values.gym_name 
          },
        }),
        new Promise<never>((_, reject) => 
          setTimeout(() => reject(new Error("Create gym function timed out after 8 seconds")), 8000)
        )
      ]);
      
      if (functionError || !gymData || !gymData.success) {
        const errorMessage = functionError?.message || gymData?.error || "Failed to create gym";
        console.error("Edge function error:", errorMessage);
        throw new Error(errorMessage);
      }
      
      console.log("Gym created successfully with ID:", gymData.gym_id);

      // Sign in the user
      console.log("Signing in with new account...");
      const { error: loginError } = await Promise.race([
        supabase.auth.signInWithPassword({
          email: values.email,
          password: values.password,
        }),
        new Promise<never>((_, reject) => 
          setTimeout(() => reject(new Error("Login after signup timed out after 8 seconds")), 8000)
        )
      ]);
      
      if (loginError) {
        console.error("Login error:", loginError);
        throw loginError;
      }
      
      console.log("Login successful, redirecting to dashboard");
      
      toast({ 
        title: 'Account created successfully', 
        description: `Your gym "${values.gym_name}" has been created!` 
      });
      
      navigate('/dashboard');
    } catch (error: any) {
      console.error("Signup error:", error);
      toast({ 
        title: 'Registration failed', 
        description: error.message || 'There was a problem creating your account.', 
        variant: 'destructive' 
      });
    } finally {
      console.log("Signup process completed, resetting loading state");
      setIsLoading(false);
    }
  };

  const onSubmit = (values: LoginFormValues | SignupFormValues) => {
    console.log("onSubmit called with values:", values);
    if (activeTab === 'login') handleLogin(values as LoginFormValues);
    else handleSignup(values as SignupFormValues);
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl text-center">Admin Portal</CardTitle>
          <CardDescription className="text-center">
            Login or create a new gym administrator account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'login' | 'signup')}>
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="login">Login</TabsTrigger>
              <TabsTrigger value="signup">Sign Up</TabsTrigger>
            </TabsList>

            <TabsContent value="login">
              <Form {...loginForm}>
                <form onSubmit={loginForm.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={loginForm.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input placeholder="you@example.com" type="email" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={loginForm.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Password</FormLabel>
                        <FormControl>
                          <Input type="password" placeholder="••••••••" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Logging in...
                      </>
                    ) : (
                      <>Login</>
                    )}
                  </Button>
                </form>
              </Form>
            </TabsContent>

            <TabsContent value="signup">
              <Form {...signupForm}>
                <form onSubmit={signupForm.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={signupForm.control}
                      name="first_name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>First Name</FormLabel>
                          <FormControl>
                            <Input placeholder="John" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={signupForm.control}
                      name="last_name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Last Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Doe" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={signupForm.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input placeholder="you@example.com" type="email" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={signupForm.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Password</FormLabel>
                        <FormControl>
                          <Input type="password" placeholder="••••••••" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={signupForm.control}
                    name="gym_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Gym Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter your gym name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Creating account...
                      </>
                    ) : (
                      <>Create Account</>
                    )}
                  </Button>
                </form>
              </Form>
            </TabsContent>
          </Tabs>
        </CardContent>
        <CardFooter className="justify-center">
          <Button variant="link" onClick={() => navigate('/')}>Back to Home</Button>
        </CardFooter>
      </Card>
    </div>
  );
};

export default AdminAuth;
