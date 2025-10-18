
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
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
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';

// Form schema
const authFormSchema = z.object({
  email: z.string().email({ message: 'Please enter a valid email address' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters' }),
});

type AuthFormValues = z.infer<typeof authFormSchema>;

const ParentAuth = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [redirectInProgress, setRedirectInProgress] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, session, profile, refreshProfile } = useAuth();
  const isPortalSubdomain = window.location.hostname.startsWith('portal.');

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

  // Initialize form
  const form = useForm<AuthFormValues>({
    resolver: zodResolver(authFormSchema),
    defaultValues: {
      email: '',
      password: '',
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

  const handleLogin = async (values: AuthFormValues) => {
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

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl text-center">Parent Portal</CardTitle>
          <CardDescription className="text-center">
            Login to access your parent account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleLogin)} className="space-y-4">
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
  );
};

export default ParentAuth;
