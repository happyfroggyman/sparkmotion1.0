
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useQuery } from '@tanstack/react-query';
import { Gym } from '@/types/supabase';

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';

// Form schema
const authFormSchema = z.object({
  email: z.string().email({ message: 'Please enter a valid email address' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters' }),
  gym_id: z.string().uuid({ message: 'Please select a gym' }),
});

type AuthFormValues = z.infer<typeof authFormSchema>;

const ParentAuth = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'login' | 'signup'>('login');
  const [currentUser, setCurrentUser] = useState<string | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  // Check if user is already logged in
  useEffect(() => {
    const checkSession = async () => {
      console.log('ParentAuth: Checking current session');
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        console.log('ParentAuth: User already signed in:', session.user.id);
        console.log('Current user email:', session.user.email);
        setCurrentUser(session.user.email);
        
        // Check user role from metadata
        const userRole = session?.user?.user_metadata?.role;
        console.log('ParentAuth: Current user role:', userRole);
        
        // If user is already a parent, redirect to parent portal
        if (userRole === 'parent') {
          console.log('ParentAuth: Parent user detected, redirecting to parent portal');
          navigate('/parent-portal');
        }
      } else {
        console.log('ParentAuth: No user signed in');
        setCurrentUser(null);
      }
    };
    checkSession();
  }, [navigate]);

  // Fetch gyms for dropdown with improved debugging
  const { data: gyms, isLoading: gymsLoading } = useQuery({
    queryKey: ['gyms'],
    queryFn: async () => {
      console.log('Parent Auth: Fetching gyms from the gyms table...');
      const { data, error } = await supabase
        .from('gyms')
        .select('id, name');

      if (error) {
        console.error('Parent Auth: Error fetching gyms:', error);
        throw new Error(error.message);
      }

      console.log('Parent Auth: Gyms fetched successfully:', data);
      return data as Gym[];
    },
  });

  // Initialize form
  const form = useForm<AuthFormValues>({
    resolver: zodResolver(authFormSchema),
    defaultValues: {
      email: '',
      password: '',
      gym_id: '',
    },
  });

  const handleLogout = async () => {
    console.log('ParentAuth: Logging out current user...');
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error('ParentAuth: Error logging out:', error.message);
        toast({
          title: 'Logout Failed',
          description: error.message || 'An error occurred during logout.',
          variant: 'destructive',
        });
        return;
      }
      console.log('ParentAuth: User logged out successfully');
      setCurrentUser(null);
      toast({
        title: 'Logged Out',
        description: 'You have been logged out successfully.',
      });
    } catch (err: any) {
      console.error('ParentAuth: Logout error:', err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle parent login
  const handleLogin = async (values: Partial<AuthFormValues>) => {
    setIsLoading(true);
    try {
      console.log('ParentAuth: Starting login process...');
      console.log('ParentAuth: Attempting login with email:', values.email);
      
      const { error } = await supabase.auth.signInWithPassword({
        email: values.email!,
        password: values.password!,
      });

      if (error) {
        console.error('ParentAuth: Login error:', error.message);
        throw error;
      }

      console.log('ParentAuth: Login successful, checking user role');
      
      // Check user role
      const { data: { session } } = await supabase.auth.getSession();
      const userRole = session?.user?.user_metadata?.role;
      console.log('ParentAuth: User role from metadata:', userRole);

      if (userRole !== 'parent') {
        console.error('ParentAuth: Non-parent user detected, logging out');
        await supabase.auth.signOut();
        throw new Error('You do not have parent permissions. Please use the appropriate login page.');
      }

      toast({
        title: 'Login successful',
        description: 'Redirecting to parent portal...',
      });

      navigate('/parent-portal');
    } catch (error: any) {
      console.error('ParentAuth: Login failed:', error.message);
      toast({
        title: 'Login failed',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
      console.log('ParentAuth: Login process completed');
    }
  };

  // Handle parent signup
  const handleSignup = async (values: AuthFormValues) => {
    setIsLoading(true);
    try {
      console.log('ParentAuth: Starting signup process...');
      console.log('ParentAuth: Creating parent user with email:', values.email);
      
      // Call the Supabase Edge Function to create the parent user
      const { data, error } = await supabase.functions.invoke('create_parent_user', {
        body: {
          email: values.email,
          password: values.password,
          gym_id: values.gym_id
        },
      });

      if (error) {
        console.error('ParentAuth: Signup error from edge function:', error);
        throw new Error(error.message || 'Failed to create parent account');
      }

      if (!data || data.error) {
        console.error('ParentAuth: Signup data error:', data?.error);
        throw new Error(data?.error || 'Failed to create parent account');
      }

      console.log('ParentAuth: Signup successful, logging in with new account');
      
      // Login with the newly created account
      const { error: loginError } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });

      if (loginError) {
        console.error('ParentAuth: Login after signup error:', loginError);
        throw loginError;
      }

      toast({
        title: 'Account created successfully',
        description: 'Welcome to the parent portal!',
      });

      navigate('/parent-portal');
    } catch (error: any) {
      console.error('ParentAuth: Registration failed:', error.message);
      toast({
        title: 'Registration failed',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
      console.log('ParentAuth: Signup process completed');
    }
  };

  const onSubmit = (values: AuthFormValues) => {
    console.log('ParentAuth: Form submitted for', activeTab);
    if (activeTab === 'login') {
      handleLogin(values);
    } else {
      handleSignup(values);
    }
  };

  const goToMainLogin = () => {
    console.log('ParentAuth: Redirecting to main login page');
    navigate('/login');
  };

  console.log('Parent Auth: Current gyms in state:', gyms);

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl text-center">Parent Portal</CardTitle>
          <CardDescription className="text-center">
            Login or create a new parent account
          </CardDescription>
        </CardHeader>
        <CardContent>
          {currentUser && (
            <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded">
              <p className="text-sm text-yellow-700">
                A user is currently logged in: <strong>{currentUser}</strong>
              </p>
              <p className="text-xs text-yellow-600 mt-1">
                This might not be a parent account. You can:
              </p>
              <div className="mt-2 space-y-2">
                <Button 
                  onClick={handleLogout} 
                  className="w-full bg-red-500 hover:bg-red-600 text-white"
                  disabled={isLoading}
                >
                  {isLoading ? 'Logging out...' : 'Logout Current User'}
                </Button>
                <Button 
                  onClick={goToMainLogin}
                  variant="outline" 
                  className="w-full"
                >
                  Go to Main Login Page
                </Button>
              </div>
            </div>
          )}
          
          <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'login' | 'signup')}>
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="login">Login</TabsTrigger>
              <TabsTrigger value="signup">Sign Up</TabsTrigger>
            </TabsList>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input placeholder="you@example.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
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

                {activeTab === 'signup' && (
                  <FormField
                    control={form.control}
                    name="gym_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Select Gym</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a gym" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {gymsLoading ? (
                              <div className="flex justify-center p-2">
                                <Loader2 className="h-4 w-4 animate-spin" />
                              </div>
                            ) : gyms && gyms.length > 0 ? (
                              gyms.map((gym) => {
                                console.log('Parent Auth: Rendering gym option:', gym);
                                return (
                                  <SelectItem key={gym.id} value={gym.id}>
                                    {gym.name}
                                  </SelectItem>
                                );
                              })
                            ) : (
                              <div className="p-2 text-center text-sm text-gray-500">
                                No gyms found. Please contact an administrator.
                              </div>
                            )}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {activeTab === 'login' ? 'Logging in...' : 'Creating account...'}
                    </>
                  ) : (
                    <>{activeTab === 'login' ? 'Login' : 'Create Account'}</>
                  )}
                </Button>
              </form>
            </Form>
          </Tabs>
        </CardContent>
        <CardFooter className="justify-center flex flex-col space-y-2">
          <Button variant="link" onClick={goToMainLogin}>
            Go to Main Login Page
          </Button>
          <Button variant="link" onClick={() => navigate('/')}>
            Back to Home
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
};

export default ParentAuth;
