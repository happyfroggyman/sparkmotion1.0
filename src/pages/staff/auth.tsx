
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

// UI Components
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';

// Form schemas
const loginFormSchema = z.object({
  email: z.string().email({ message: 'Please enter a valid email address' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters' }),
});

const signupFormSchema = z.object({
  email: z.string().email({ message: 'Please enter a valid email address' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters' }),
  first_name: z.string().min(1, { message: 'First name is required' }),
  last_name: z.string().min(1, { message: 'Last name is required' }),
  gym_code: z.string().min(4, { message: 'Please enter a valid gym code' }),
});

type LoginFormValues = z.infer<typeof loginFormSchema>;
type SignupFormValues = z.infer<typeof signupFormSchema>;

const StaffAuth = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'login' | 'signup'>('login');
  const navigate = useNavigate();
  const { toast } = useToast();

  // Initialize forms
  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { 
      email: '', 
      password: '' 
    },
  });

  const signupForm = useForm<SignupFormValues>({
    resolver: zodResolver(signupFormSchema),
    defaultValues: { 
      email: '', 
      password: '', 
      first_name: '', 
      last_name: '', 
      gym_code: '' 
    },
  });

  // Handle staff login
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
      
      if (userRole !== 'staff') {
        console.log("User is not a staff member, signing out...");
        await supabase.auth.signOut();
        throw new Error('You do not have staff permissions. Please use the appropriate login page.');
      }

      console.log("Staff role verified, redirecting to staff portal...");
      toast({
        title: 'Login successful',
        description: 'Redirecting to staff portal...',
      });

      // Immediate redirect to staff portal
      navigate('/staff-portal');
    } catch (error: any) {
      console.error("Login process failed:", error);
      toast({ 
        title: 'Login failed', 
        description: error.message, 
        variant: 'destructive' 
      });
      setIsLoading(false);
    }
  };

  // Handle staff signup
  const handleSignup = async (values: SignupFormValues) => {
    setIsLoading(true);
    try {
      console.log("Starting staff signup process with values:", values);

      // Call the Supabase Edge Function to create the staff user with the gym code
      const { data, error } = await supabase.functions.invoke('create_staff_user', {
        body: {
          email: values.email,
          password: values.password,
          first_name: values.first_name,
          last_name: values.last_name,
          gym_code: values.gym_code
        },
      });

      if (error) {
        console.error("Edge function error:", error);
        throw new Error(error.message || 'Failed to create staff account');
      }

      if (!data || data.error) {
        console.error("Data error:", data?.error);
        throw new Error(data?.error || 'Failed to create staff account');
      }

      console.log("Staff account created successfully:", data);

      // Login with the newly created account
      const { error: loginError } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });

      if (loginError) {
        console.error("Login error after signup:", loginError);
        throw loginError;
      }

      toast({
        title: 'Account created successfully',
        description: 'Welcome to the staff portal!',
      });

      // Immediate redirect to staff portal
      navigate('/staff-portal');
    } catch (error: any) {
      console.error("Signup error:", error);
      toast({
        title: 'Registration failed',
        description: error.message,
        variant: 'destructive',
      });
      setIsLoading(false);
    }
  };

  const onSubmit = (values: LoginFormValues | SignupFormValues) => {
    if (activeTab === 'login') {
      handleLogin(values as LoginFormValues);
    } else {
      handleSignup(values as SignupFormValues);
    }
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl text-center">Staff Portal</CardTitle>
          <CardDescription className="text-center">
            Login or create a new staff account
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
                    name="gym_code"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Gym Code</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Enter the gym code you received from your admin" 
                            {...field}
                            className="uppercase"
                            onChange={(e) => {
                              // Convert to uppercase for consistent code format
                              field.onChange(e.target.value.toUpperCase())
                            }}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button type="submit" className="w-full" disabled={isLoading}>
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

export default StaffAuth;
