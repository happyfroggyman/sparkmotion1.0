
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { getSupabase } from '@/lib/supabaseClient';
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
import { ForgotPasswordDialog } from '@/components/auth/ForgotPasswordDialog';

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
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const supabase = getSupabase();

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
      console.log("Starting staff signup process with values:", { ...values, password: '[REDACTED]' });
      
      // First validate gym code with retry logic
      let gymData;
      let gymAttempts = 0;
      const gymMaxAttempts = 3;

      while (gymAttempts < gymMaxAttempts) {
        gymAttempts++;
        console.log(`Gym code validation attempt ${gymAttempts}/${gymMaxAttempts}`);

        try {
          // Check if validate_gym_code function exists, otherwise query directly
          const { data, error } = await supabase.functions.invoke('validate_gym_code', {
            body: { code: values.gym_code.toUpperCase() }
          });
          
          if (error) {
            console.error(`Gym code validation error (attempt ${gymAttempts}):`, error.message, error);
            if (gymAttempts === gymMaxAttempts) {
              throw new Error('Invalid gym code. Please check your code and try again.');
            }
            await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, gymAttempts - 1)));
            continue;
          }

          if (!data?.success || !data.gym_id) {
            console.error(`Invalid gym code response (attempt ${gymAttempts}):`, data);
            if (gymAttempts === gymMaxAttempts) {
              throw new Error('Invalid gym code. Please check your code and try again.');
            }
            await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, gymAttempts - 1)));
            continue;
          }

          gymData = { id: data.gym_id, name: data.gym_name };
          console.log(`Found gym: ${gymData.name} (${gymData.id})`);
          break;
        } catch (error: any) {
          console.error(`Gym code validation attempt ${gymAttempts} failed:`, error.message, error);
          
          // Fallback to direct database query if edge function fails
          if (gymAttempts === gymMaxAttempts) {
            console.log("Attempting direct gym lookup fallback...");
            try {
              const { data: directGymData, error: directGymError } = await supabase
                .from('gyms')
                .select('id, name, signup_code')
                .ilike('signup_code', values.gym_code.toUpperCase())
                .single();

              if (directGymError || !directGymData) {
                console.error("Direct gym lookup failed:", directGymError);
                throw new Error('Invalid gym code. Please check your code and try again.');
              }

              gymData = { id: directGymData.id, name: directGymData.name };
              console.log(`Found gym via direct lookup: ${gymData.name} (${gymData.id})`);
              break;
            } catch (fallbackError: any) {
              console.error("Gym lookup fallback failed:", fallbackError);
              throw new Error('Invalid gym code. Please check your code and try again.');
            }
          }
          
          await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, gymAttempts - 1)));
        }
      }

      if (!gymData) {
        throw new Error('Failed to validate gym code after multiple attempts.');
      }

      // Now create staff user with validated gym
      let edgeSuccess = false;
      let edgeAttempts = 0;
      const edgeMaxAttempts = 3;
      let lastError = null;

      while (!edgeSuccess && edgeAttempts < edgeMaxAttempts) {
        edgeAttempts++;
        console.log(`Edge function attempt ${edgeAttempts}/${edgeMaxAttempts}`);
        
        try {
          const { data, error } = await supabase.functions.invoke('create_staff_user', {
            body: {
              email: values.email,
              password: values.password,
              first_name: values.first_name,
              last_name: values.last_name,
              gym_id: gymData.id
            },
          });

          if (error) {
            console.error(`Edge function error (attempt ${edgeAttempts}):`, error.message, error);
            lastError = error;
            if (edgeAttempts < edgeMaxAttempts) {
              const delay = 1000 * Math.pow(2, edgeAttempts - 1);
              console.log(`Retrying in ${delay}ms...`);
              await new Promise(resolve => setTimeout(resolve, delay));
              continue;
            }
            throw error;
          }

          if (!data || data.error) {
            console.error(`Data error (attempt ${edgeAttempts}):`, data?.error);
            lastError = new Error(data?.error || 'Failed to create staff account');
            if (edgeAttempts < edgeMaxAttempts) {
              const delay = 1000 * Math.pow(2, edgeAttempts - 1);
              console.log(`Retrying in ${delay}ms...`);
              await new Promise(resolve => setTimeout(resolve, delay));
              continue;
            }
            throw lastError;
          }

          console.log("Staff account created successfully:", data);
          edgeSuccess = true;
        } catch (error: any) {
          console.error(`Edge function attempt ${edgeAttempts} failed:`, error.message, error);
          lastError = error;
          if (edgeAttempts < edgeMaxAttempts) {
            const delay = 1000 * Math.pow(2, edgeAttempts - 1);
            console.log(`Retrying in ${delay}ms...`);
            await new Promise(resolve => setTimeout(resolve, delay));
          }
        }
      }

      if (!edgeSuccess) {
        throw lastError || new Error('Failed to create staff account after multiple attempts');
      }

      console.log("Attempting to log in with new account...");
      const { data: authData, error: loginError } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });

      if (loginError) {
        console.error("Login error after signup:", loginError);
        throw new Error(`Account created but login failed: ${loginError.message}`);
      }

      // Refresh session to load metadata
      console.log("Refreshing session to load metadata...");
      const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
      if (refreshError) {
        console.warn("Session refresh warning:", refreshError);
      } else {
        console.log("Session refreshed successfully");
      }

      const { data: { session } } = await supabase.auth.getSession();
      const userRole = session?.user?.user_metadata?.role;
      const gymId = session?.user?.user_metadata?.gym_id;
      console.log("Final session check - Role:", userRole, "Gym ID:", gymId);

      if (userRole !== 'staff') {
        console.warn("User role not set correctly, but continuing...");
      }

      toast({
        title: 'Account created successfully',
        description: 'Welcome to the staff portal!',
      });

      // Delayed redirect to ensure state updates
      setTimeout(() => navigate('/staff-portal'), 500);
    } catch (error: any) {
      console.error("Signup process failed:", error);
      toast({
        title: 'Registration failed',
        description: error.message || 'An unexpected error occurred during signup',
        variant: 'destructive',
      });
    } finally {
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
                  <div className="flex justify-end">
                    <Button 
                      type="button" 
                      variant="link" 
                      className="p-0 h-auto text-sm"
                      onClick={() => setForgotPasswordOpen(true)}
                    >
                      Forgot password?
                    </Button>
                  </div>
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
      
      <ForgotPasswordDialog 
        open={forgotPasswordOpen} 
        onOpenChange={setForgotPasswordOpen}
      />
    </div>
  );
};

export default StaffAuth;
