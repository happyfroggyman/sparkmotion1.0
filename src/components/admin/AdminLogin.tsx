
import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabaseClient';
import { ForgotPasswordDialog } from '@/components/auth/ForgotPasswordDialog';

const loginFormSchema = z.object({
  email: z.string().email({ message: 'Please enter a valid email address' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters' }),
});

type LoginFormValues = z.infer<typeof loginFormSchema>;

const AdminLogin = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, profile } = useAuth();

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: '', password: '' },
  });

  // If user is already authenticated and has a gym, redirect to dashboard
  useEffect(() => {
    if (user && profile?.gym_id) {
      console.log('User already authenticated and has gym_id, redirecting to dashboard');
      navigate('/dashboard');
    }
  }, [user, profile, navigate]);

  const checkSubscriptionStatus = async (userId: string) => {
    try {
      console.log('AdminLogin: Checking subscription for user:', userId);
      
      // Simplified query to avoid RLS recursion issues - get all subscriptions
      const { data: subscriptions, error } = await supabase
        .from('subscriptions')
        .select('status, plan, trial_end')
        .eq('user_id', userId);

      if (error && error.code !== 'PGRST116') { // PGRST116: No rows returned
        console.error('AdminLogin: Subscription check error:', error);
        return false;
      }

      // Check for active or trialing subscriptions in application logic
      const hasValidSubscription = subscriptions && subscriptions.some(sub => 
        sub.status === 'active' || sub.status === 'trialing'
      );
      
      console.log('AdminLogin: Subscription check result:', { subscriptions, hasValidSubscription });
      return hasValidSubscription;
    } catch (error) {
      console.error('AdminLogin: Error checking subscription:', error);
      return false;
    }
  };

  const handleLogin = async (values: LoginFormValues) => {
    setIsLoading(true);
    const startTime = Date.now();
    const minimumLoadingDuration = 1000; // 1 second minimum loading time
    
    try {
      console.log("Starting login process...");
      const { data, error } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });
      
      if (error) {
        console.error("Login error:", error);
        throw error;
      }

      console.log("Login successful, checking user role from database...");
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('role')
        .eq('id', data.user.id)
        .single();

      if (userError || !userData) {
        console.error("Failed to fetch user data:", userError);
        await supabase.auth.signOut();
        throw new Error('Failed to verify user permissions.');
      }

      // Check if user is admin
      if (userData.role !== 'admin') {
        console.log("User is not an admin (role:", userData.role, "), signing out...");
        await supabase.auth.signOut();
        
        toast({
          title: "Access Denied",
          description: "Only administrators can access this portal. Staff users should use the Staff Portal.",
          variant: "destructive",
        });
        
        // Redirect staff to staff auth
        if (userData.role === 'staff') {
          navigate('/staff/auth');
        }
        return;
      }

      console.log("Admin role verified, checking subscription status...");
      const hasActiveSubscription = await checkSubscriptionStatus(data.user.id);

      const elapsedTime = Date.now() - startTime;
      if (elapsedTime < minimumLoadingDuration) {
        await new Promise(resolve => setTimeout(resolve, minimumLoadingDuration - elapsedTime));
      }

      if (hasActiveSubscription) {
        console.log("Valid subscription found (active or trialing), redirecting to dashboard...");
        toast({ title: 'Login successful', description: 'Redirecting to dashboard...' });
        navigate('/dashboard');
      } else {
        console.log("No valid subscription found, redirecting to subscribe page...");
        toast({ 
          title: 'Subscription required', 
          description: 'Please subscribe to access the admin dashboard.',
          variant: 'default'
        });
        navigate('/admin/subscribe');
      }
    } catch (error: any) {
      console.error("Login process failed:", error);
      toast({ title: 'Login failed', description: error.message, variant: 'destructive' });
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20 flex flex-col">
      {/* Header */}
      <header className="border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-10">
        <div className="container mx-auto flex items-center p-4">
          <Button variant="ghost" onClick={() => navigate('/')} className="mr-2">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Home
          </Button>
          <h2 className="text-xl font-bold gym-gradient-text ml-auto">SparkMotion</h2>
        </div>
      </header>
      
      {/* Auth Container */}
      <div className="flex-1 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl text-center">Admin Login</CardTitle>
            <CardDescription className="text-center">
              Sign in to your administrator account
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...loginForm}>
              <form onSubmit={loginForm.handleSubmit(handleLogin)} className="space-y-4">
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
            
            <div className="mt-4 text-center">
              <Button variant="link" asChild>
                <Link to="/admin/signup">Don't have an account? Sign up here</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
        
        <ForgotPasswordDialog 
          open={forgotPasswordOpen} 
          onOpenChange={setForgotPasswordOpen}
        />
      </div>
      
      {/* Footer */}
      <footer className="border-t py-6">
        <div className="container mx-auto text-center text-sm text-muted-foreground">
          © 2025 SparkMotion. All rights reserved.
        </div>
      </footer>
    </div>
  );
};

export default AdminLogin;
