import { useState } from 'react';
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
  const navigate = useNavigate();
  const { toast } = useToast();
  
  // Check if we're on portal subdomain and extract gymSlug from URL
  const isPortalSubdomain = window.location.hostname.startsWith('portal.');
  const pathParts = window.location.pathname.split('/');
  const gymSlug = isPortalSubdomain && pathParts.length > 1 ? pathParts[1] : null;

  // Fetch gyms for dropdown using secure function
  const { data: gyms, isLoading: gymsLoading } = useQuery({
    queryKey: ['gyms'],
    queryFn: async () => {
      console.log('Parent Auth: Fetching gyms using secure function...');
      const { data, error } = await supabase
        .rpc('get_public_gym_list');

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

  // Handle parent login
  const handleLogin = async (values: Partial<AuthFormValues>) => {
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: values.email!,
        password: values.password!,
      });

      if (error) {
        throw error;
      }

      // Check user role
      const { data: { session } } = await supabase.auth.getSession();
      const userRole = session?.user?.user_metadata?.role;

      if (userRole !== 'parent') {
        await supabase.auth.signOut();
        throw new Error('You do not have parent permissions. Please use the appropriate login page.');
      }

      toast({
        title: 'Login successful',
        description: 'Redirecting to parent portal...',
      });

      // Redirect based on subdomain
      if (isPortalSubdomain && gymSlug) {
        navigate(`/${gymSlug}`);
      } else {
        navigate('/parent-portal');
      }
    } catch (error: any) {
      toast({
        title: 'Login failed',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Handle parent signup
  const handleSignup = async (values: AuthFormValues) => {
    setIsLoading(true);
    try {
      // Call the Supabase Edge Function to create the parent user
      const { data, error } = await supabase.functions.invoke('create_parent_user', {
        body: {
          email: values.email,
          password: values.password,
          gym_id: values.gym_id
        },
      });

      if (error) {
        throw new Error(error.message || 'Failed to create parent account');
      }

      if (!data || data.error) {
        throw new Error(data?.error || 'Failed to create parent account');
      }

      // Login with the newly created account
      const { error: loginError } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });

      if (loginError) {
        throw loginError;
      }

      toast({
        title: 'Account created successfully',
        description: 'Welcome to the parent portal!',
      });

      // Redirect based on subdomain
      if (isPortalSubdomain && gymSlug) {
        navigate(`/${gymSlug}`);
      } else {
        navigate('/parent-portal');
      }
    } catch (error: any) {
      toast({
        title: 'Registration failed',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const onSubmit = (values: AuthFormValues) => {
    if (activeTab === 'login') {
      handleLogin(values);
    } else {
      handleSignup(values);
    }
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
        <CardFooter className="justify-center">
          <Button variant="link" onClick={() => navigate('/')}>
            Back to Home
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
};

export default ParentAuth;
