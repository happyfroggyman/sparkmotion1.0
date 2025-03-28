import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { createClient } from '@supabase/supabase-js';
import { useToast } from '@/hooks/use-toast';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';

// Singleton Supabase client to avoid multiple GoTrueClient instances
const supabaseUrl = 'https://iaxqiebomkbwebxhzqcb.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlheHFpZWJvbWtid2VieGh6cWNiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDI3Njg3MDQsImV4cCI6MjA1ODM0NDcwNH0.A1nVCBoveJVhRj1ZiBqQqrr-PfQcs9ZUXmQCfn1wTvA';
const freshSupabase = createClient(supabaseUrl, supabaseAnonKey);

// Define schemas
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

  const checkUserExists = async (email: string): Promise<boolean> => {
    try {
      console.log(`Checking if user exists: ${email}`);

      // Step 1: Check public.users table via Edge Function (using proxy in development)
      console.log("Checking public.users table via Edge Function...");
      const publicCheckResponse = await Promise.race([
        fetch('/api/functions/check_user_in_public_users', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${supabaseAnonKey}`
          },
          body: JSON.stringify({ email }),
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Check public.users timed out after 10 seconds')), 10000)
        ),
      ]);
      
      if (!publicCheckResponse.ok) {
        const errorText = await publicCheckResponse.text();
        console.error("Error checking public.users:", errorText);
        return false;
      }
      
      const publicCheckData = await publicCheckResponse.json();
      const existsInPublicUsers = publicCheckData?.exists || false;
      console.log(`User exists in public.users: ${existsInPublicUsers}`);
      if (existsInPublicUsers) return true;

      // Step 2: Check auth.users table via Edge Function (using proxy in development)
      console.log("Checking auth.users table via Edge Function...");
      const authCheckResponse = await Promise.race([
        fetch('/api/functions/check_user_in_auth', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${supabaseAnonKey}`
          },
          body: JSON.stringify({ email }),
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Check auth.users timed out after 10 seconds')), 10000)
        ),
      ]);
      
      if (!authCheckResponse.ok) {
        const errorText = await authCheckResponse.text();
        console.error("Error checking auth.users:", errorText);
        return false;
      }
      
      const authCheckData = await authCheckResponse.json();
      const existsInAuthUsers = authCheckData?.exists || false;
      console.log(`User exists in auth.users: ${existsInAuthUsers}`);
      return existsInAuthUsers;
    } catch (error) {
      console.error("Error in checkUserExists:", error);
      return false;
    }
  };

  const handleLogin = async (values: LoginFormValues) => {
    setIsLoading(true);
    try {
      console.log("Starting login process...");
      const { error } = await freshSupabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });
      
      if (error) {
        console.error("Login error:", error);
        throw error;
      }

      console.log("Login successful, checking user role...");
      const { data: { session } } = await freshSupabase.auth.getSession();
      const userRole = session?.user?.user_metadata?.role;
      
      if (userRole !== 'admin') {
        console.log("User is not an admin, signing out...");
        await freshSupabase.auth.signOut();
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
      console.log("Creating auth user...");
      
      const startTime = Date.now();
      
      let signupCompleted = false;
      let authData: any = null;
      let authError: any = null;
      
      try {
        const result = await Promise.race([
          freshSupabase.auth.signUp({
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
            setTimeout(() => reject(new Error("Auth signup timed out after 30 seconds")), 30000) // Increased to 30 seconds
          )
        ]);
        
        authData = result.data;
        authError = result.error;
        signupCompleted = true;
        
        console.log("Auth signup completed in", (Date.now() - startTime) / 1000, "seconds");
      } catch (error: any) {
        console.error("Auth signup error:", error);
        authError = error;
      }
      
      if (authError) {
        console.error("Auth error details:", authError);
        throw authError;
      }
      
      if (!signupCompleted || !authData?.user) {
        throw new Error("Failed to create user account");
      }

      console.log("User created successfully with ID:", authData.user.id);
      
      console.log("Proceeding to create gym...");
      console.log("Calling edge function to create gym and handle user insertion...");
      
      const gymResponse = await fetch('/api/functions/create_gym_on_admin_signup', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${supabaseAnonKey}`
        },
        body: JSON.stringify({ 
          user_id: authData.user.id, 
          email: values.email,
          first_name: values.first_name,
          last_name: values.last_name,
          gym_name: values.gym_name 
        }),
      });

      if (!gymResponse.ok) {
        const errorText = await gymResponse.text();
        console.error("Edge function error:", errorText);
        throw new Error("Failed to create gym");
      }

      const gymData = await gymResponse.json();
      if (!gymData || !gymData.success) {
        const errorMessage = gymData?.error || "Failed to create gym";
        console.error("Edge function error:", errorMessage);
        throw new Error(errorMessage);
      }
      
      console.log("Gym created successfully with ID:", gymData.gym_id);

      console.log("Signing in with new account...");
      const { error: loginError } = await Promise.race([
        freshSupabase.auth.signInWithPassword({
          email: values.email,
          password: values.password,
        }),
        new Promise<never>((_, reject) => 
          setTimeout(() => reject(new Error("Login after signup timed out after 20 seconds")), 20000) // Increased to 20 seconds
        )
      ]);
      
      if (loginError) {
        console.error("Login error:", loginError);
        throw loginError;
      }
      
      console.log("Login successful, waiting before redirecting to dashboard...");
      
      // Add a 1-second delay to ensure database operations are complete
      await new Promise(resolve => setTimeout(resolve, 1000));
      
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
