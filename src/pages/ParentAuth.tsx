import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useGymBranding } from '@/hooks/useGymBranding';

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
  confirmPassword: z.string().min(6, { message: 'Password must be at least 6 characters' }),
  firstName: z.string().min(1, { message: 'First name is required' }),
  lastName: z.string().min(1, { message: 'Last name is required' }),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type LoginFormValues = z.infer<typeof loginFormSchema>;
type SignupFormValues = z.infer<typeof signupFormSchema>;

const ParentAuth = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [redirectInProgress, setRedirectInProgress] = useState(false);
  const [activeTab, setActiveTab] = useState<'login' | 'signup'>('login');
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, session, profile, refreshProfile } = useAuth();
  const { gymSlug } = useParams<{ gymSlug: string }>();
  const isPortalSubdomain = window.location.hostname.startsWith('portal.');
  
  // Fetch and apply gym branding
  const { branding, isLoading: brandingLoading } = useGymBranding(gymSlug);

  // Check if user is already logged in
  useEffect(() => {
    const checkSession = async () => {
      console.log('ParentAuth: Checking current session');
      
      if (session && user) {
        // If we have a session and user, check their role
        const userRole = profile?.role || user?.user_metadata?.role;
        
        if (userRole === 'parent' && !redirectInProgress) {
          console.log('ParentAuth: Parent user already signed in:', user.id);
          
          // Double check session with Supabase
          const { data } = await supabase.auth.getSession();
          if (data.session) {
            console.log('ParentAuth: Session confirmed with Supabase, redirecting to parent portal');
            setRedirectInProgress(true);
            
            // Add a small delay before redirecting to ensure auth state is stable
            setTimeout(async () => {
              // Fetch gym slug for proper redirect
              const { data: userData } = await supabase
                .from('users')
                .select('gym_id')
                .eq('id', user.id)
                .single();
              
              if (userData?.gym_id) {
                const { data: gymData } = await supabase
                  .from('gyms')
                  .select('slug')
                  .eq('id', userData.gym_id)
                  .single();
                
                    if (gymData?.slug) {
                      if (isPortalSubdomain) {
                        navigate(`/${gymData.slug}`);
                      } else {
                        navigate(`/${gymData.slug}/parent-portal`);
                      }
                      return;
                    }
              }
              
              // Fallback to legacy route
              navigate('/parent-portal');
            }, 500);
          }
        }
      }
    };
    
    if (!isLoading && session && user) {
      checkSession();
    }
  }, [session, user, profile, navigate, toast, isLoading]);

  // Initialize forms
  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const signupForm = useForm<SignupFormValues>({
    resolver: zodResolver(signupFormSchema),
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
      firstName: '',
      lastName: '',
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

  const handleLogin = async (values: LoginFormValues) => {
    setIsLoading(true);
    
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });

      if (error) throw error;

      if (data.user) {
        console.log('User logged in successfully:', data.user.id);
        
        // Fetch user profile to verify role and get gym info
        const { data: userData, error: userError } = await supabase
          .from('users')
          .select('role, gym_id')
          .eq('id', data.user.id)
          .single();

        if (userError) {
          console.error('Error fetching user role:', userError);
          throw new Error('Failed to verify user role');
        }

        // Verify the user is a parent
        if (userData.role !== 'parent') {
          console.error('User is not a parent:', userData.role);
          await supabase.auth.signOut();
          throw new Error('This login is for parents only');
        }

        // Fetch gym slug for redirect
        const { data: gymData, error: gymError } = await supabase
          .from('gyms')
          .select('slug')
          .eq('id', userData.gym_id)
          .single();

          if (gymError || !gymData) {
            console.error('Error fetching gym slug:', gymError);
            // Fallback to legacy route if gym slug not available
            navigate('/parent-portal');
          } else {
            setRedirectInProgress(true);
            
            // Update auth context
            await refreshProfile?.();
            
            // Show success message and navigate to gym-specific portal home
            toast({
              title: "Login successful",
              description: "Welcome back!",
            });
            
            if (isPortalSubdomain) {
              navigate(`/${gymData.slug}`, { replace: true });
            } else {
              navigate(`/${gymData.slug}/parent-portal`, { replace: true });
            }
          }
      }
    } catch (error: any) {
      console.error('Login error:', error);
      toast({
        title: "Login failed",
        description: error.message || "Please check your credentials and try again",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
      setRedirectInProgress(false);
    }
  };

  const handleSignup = async (values: SignupFormValues) => {
    setIsLoading(true);
    
    try {
      // Get gym_id from the URL slug
      if (!gymSlug) {
        throw new Error('Gym not found. Please use a valid gym link.');
      }

      const { data: gymData, error: gymError } = await supabase
        .from('gyms')
        .select('id')
        .eq('slug', gymSlug)
        .single();

      if (gymError || !gymData) {
        throw new Error('Gym not found. Please contact support.');
      }

      // Call the Supabase Edge Function to create the parent user
      const { data, error } = await supabase.functions.invoke('create_user', {
        body: {
          email: values.email,
          password: values.password,
          first_name: values.firstName,
          last_name: values.lastName,
          role: 'parent',
          gym_id: gymData.id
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
        navigate(`/${gymSlug}`, { replace: true });
      } else {
        navigate(`/${gymSlug}/parent-portal`, { replace: true });
      }
    } catch (error: any) {
      console.error('Signup error:', error);
      toast({
        title: "Signup failed",
        description: error.message || "Please try again",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="relative min-h-screen flex items-center justify-center p-4"
      style={{
        backgroundColor: branding?.primary_color || '#1E40AF',
        backgroundImage: branding?.background_image_url ? `url(${branding.background_image_url})` : undefined,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      }}
    >
      {branding?.background_transparency && branding?.background_image_url && (
        <div className="absolute inset-0 bg-black/30" />
      )}
      {branding?.logo_url && (
        <div className="absolute top-6 w-full flex justify-center z-10">
          <img
            src={branding.logo_url}
            alt="Gym Logo"
            className="h-16 w-16 rounded-full object-cover border-2 border-white/30 shadow-md"
          />
        </div>
      )}
      <div className="relative z-10 w-full max-w-md">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl text-center">Parent Portal</CardTitle>
          <CardDescription className="text-center">
            {activeTab === 'login' ? 'Login to access your account' : 'Create a new parent account'}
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
                <form onSubmit={loginForm.handleSubmit(handleLogin)} className="space-y-4">
                  <FormField
                    control={loginForm.control}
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

                  <Button type="submit" className="w-full" disabled={isLoading || redirectInProgress}>
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Logging in...
                      </>
                    ) : redirectInProgress ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Redirecting...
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
                <form onSubmit={signupForm.handleSubmit(handleSignup)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={signupForm.control}
                      name="firstName"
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
                      name="lastName"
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
                          <Input placeholder="you@example.com" {...field} />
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
                    name="confirmPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Confirm Password</FormLabel>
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
        <CardFooter className="justify-center flex flex-col space-y-2">
          <Button variant="link" onClick={() => {
            if (isPortalSubdomain) {
              // Extract gymSlug from current URL path
              const pathParts = window.location.pathname.split('/').filter(Boolean);
              const gymSlug = pathParts[0];
              navigate(`/${gymSlug}`);
            } else {
              navigate('/');
            }
          }}>
            Back to Home
          </Button>
        </CardFooter>
      </Card>
    </div>
    
    <ForgotPasswordDialog 
      open={forgotPasswordOpen} 
      onOpenChange={setForgotPasswordOpen}
      redirectPath="/reset-password"
    />
  </div>
  );
};

export default ParentAuth;
