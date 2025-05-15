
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

  // Check if user is already logged in
  useEffect(() => {
    const checkSession = async () => {
      console.log('ParentAuth: Checking current session');
      
      if (session && user && profile?.role === 'parent' && !redirectInProgress) {
        console.log('ParentAuth: Parent user already signed in:', user.id);
        
        // Double check session with Supabase
        const { data } = await supabase.auth.getSession();
        if (data.session) {
          console.log('ParentAuth: Session confirmed with Supabase, redirecting to parent portal');
          setRedirectInProgress(true);
          
          // Add a small delay before redirecting to ensure auth state is stable
          setTimeout(() => {
            navigate('/parent-portal');
          }, 500);
        }
      } else if (session && user && profile?.role !== 'parent') {
        console.log('ParentAuth: Non-parent user detected:', profile?.role);
        toast({
          title: "Wrong account type",
          description: "This login is for parent accounts only. Please use the appropriate login page.",
          variant: "destructive"
        });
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

  // Handle parent login
  const handleLogin = async (values: AuthFormValues) => {
    setIsLoading(true);
    try {
      console.log('ParentAuth: Starting login process...');
      console.log('ParentAuth: Attempting login with email:', values.email);
      
      const { data, error } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });

      if (error) {
        console.error('ParentAuth: Login error:', error.message);
        throw error;
      }

      console.log('ParentAuth: Login successful, checking user role');
      
      // Add a delay to ensure auth state is updated
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Manually refresh profile to get updated role info
      if (refreshProfile) {
        console.log('ParentAuth: Refreshing user profile');
        await refreshProfile();
      }
      
      // Check user role
      const userRole = data.user?.user_metadata?.role;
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

      // Set redirect flag to prevent duplicate redirects
      setRedirectInProgress(true);
      
      // Adding a slight delay before redirect to ensure all auth state is updated
      setTimeout(() => {
        navigate('/parent-portal');
      }, 500);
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
          {user && (
            <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded">
              <p className="text-sm text-yellow-700">
                A user is currently logged in: <strong>{user.email}</strong>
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
              </div>
            </div>
          )}
          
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
          <Button variant="link" onClick={() => navigate('/')}>
            Back to Home
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
};

export default ParentAuth;
