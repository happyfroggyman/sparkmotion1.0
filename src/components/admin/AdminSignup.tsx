
import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { getSupabase } from '@/lib/supabaseClient';
import { useToast } from '@/hooks/use-toast';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

const supabase = getSupabase();

const signupFormSchema = z.object({
  email: z.string().email({ message: 'Please enter a valid email address' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters' }),
  first_name: z.string().min(1, { message: 'First name is required' }),
  last_name: z.string().min(1, { message: 'Last name is required' }),
  gym_name: z.string().min(3, { message: 'Gym name must be at least 3 characters' }),
  access_code: z.string().min(1, { message: 'Beta access code is required' }),
});

type SignupFormValues = z.infer<typeof signupFormSchema>;

const AdminSignup = () => {
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, profile, setProfile, setLoading: setAuthLoading } = useAuth();

  const signupForm = useForm<SignupFormValues>({
    resolver: zodResolver(signupFormSchema),
    defaultValues: { email: '', password: '', first_name: '', last_name: '', gym_name: '', access_code: '' },
  });

  // If user is already authenticated and has a gym, redirect to dashboard
  useEffect(() => {
    if (user && profile?.gym_id) {
      console.log('User already authenticated and has gym_id, redirecting to dashboard');
      navigate('/dashboard');
    }
  }, [user, profile, navigate]);

  // Generate a unique signup code
  const generateSignupCode = () => {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  };

  const checkUserExists = async (email: string): Promise<boolean> => {
    try {
      console.log(`Checking if user exists: ${email}`);

      const { data: publicCheckData, error: publicCheckError } = await Promise.race([
        supabase.functions.invoke('check_user_in_public_users', {
          body: { email },
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Check public.users timed out after 5 seconds')), 5000)
        ),
      ]);
      if (publicCheckError) {
        console.error("Error checking public.users:", publicCheckError);
        return false;
      }
      const existsInPublicUsers = publicCheckData?.exists || false;
      console.log(`User exists in public.users: ${existsInPublicUsers}`);
      if (existsInPublicUsers) return true;

      const { data: authCheckData, error: authCheckError } = await Promise.race([
        supabase.functions.invoke('check_user_in_auth', {
          body: { email },
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Check auth.users timed out after 5 seconds')), 5000)
        ),
      ]);
      if (authCheckError) {
        console.error("Error checking auth.users:", authCheckError);
        return false;
      }
      const existsInAuthUsers = authCheckData?.exists || false;
      console.log(`User exists in auth.users: ${existsInAuthUsers}`);
      return existsInAuthUsers;
    } catch (error) {
      console.error("Error in checkUserExists:", error);
      return false;
    }
  };

  const checkSubscriptionStatus = async (userId: string): Promise<boolean> => {
    try {
      console.log('AdminSignup: Checking subscription status for user:', userId);
      
      // Simplified query to avoid RLS recursion issues - get all subscriptions
      const { data: subscriptions, error } = await supabase
        .from('subscriptions')
        .select('status, plan, trial_end')
        .eq('user_id', userId);

      if (error && error.code !== 'PGRST116') {
        console.error('AdminSignup: Error checking subscription:', error);
        return false;
      }

      // Check for active or trialing subscriptions in application logic
      const hasActiveSubscription = subscriptions && subscriptions.some(sub => 
        sub.status === 'active' || sub.status === 'trialing'
      );
      
      console.log('AdminSignup: Has active subscription:', hasActiveSubscription, 'Subscriptions:', subscriptions);
      return hasActiveSubscription;
    } catch (error) {
      console.error('AdminSignup: Error in checkSubscriptionStatus:', error);
      return false;
    }
  };

  const handleSignup = async (values: SignupFormValues) => {
    console.log("handleSignup called with values:", values);
    setIsLoading(true);
    const startTime = Date.now();
    const minimumLoadingDuration = 1000; // 1 second minimum loading time
    
    try {
      // Validate beta access code first
      const validAccessCode = import.meta.env.VITE_BETA_ACCESS_CODE;
      if (!validAccessCode || values.access_code !== validAccessCode) {
        throw new Error("Invalid beta access code. Please contact support for access.");
      }
      
      console.log("Access code validated, checking if user already exists...");
      const userExists = await checkUserExists(values.email);
      
      if (userExists) {
        throw new Error("An account with this email already exists. Please use login instead.");
      }
      
      console.log("Starting signup process...");
      console.log("Creating auth user...");
      
      let signupCompleted = false;
      let authData: any = null;
      let authError: any = null;
      
      try {
        const result = await Promise.race([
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
            setTimeout(() => reject(new Error("Auth signup timed out after 15 seconds")), 15000)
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
      
      // Generate unique codes for the gym - both staff and parent codes
      const staffSignupCode = generateSignupCode();
      const parentSignupCode = generateSignupCode();
      
      console.log("Generated codes - Staff:", staffSignupCode, "Parent:", parentSignupCode);
      
      // Generate fallback gym_id client-side
      const fallbackGymId = crypto.randomUUID();
      console.log("Generated fallback gym_id:", fallbackGymId);
      
      console.log("Calling edge function to create gym and handle user insertion...");
      
      let gymData: any = null;
      let functionError: any = null;
      let gymCreated = false;
      
      // Retry logic for edge function with exponential backoff (up to 3 attempts)
      const maxRetries = 3;
      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        console.log(`Gym creation attempt ${attempt}/${maxRetries}`);
        
        try {
          const result = await Promise.race([
            supabase.functions.invoke('create_gym_on_admin_signup', {
              body: { 
                user_id: authData.user.id, 
                email: values.email,
                first_name: values.first_name,
                last_name: values.last_name,
                gym_name: values.gym_name,
                staff_signup_code: staffSignupCode,
                parent_signup_code: parentSignupCode,
                fallback_gym_id: fallbackGymId
              },
            }),
            new Promise<never>((_, reject) => 
              setTimeout(() => reject(new Error(`Create gym function timed out after 20 seconds (attempt ${attempt})`)), 20000)
            )
          ]);
          
          gymData = result.data;
          functionError = result.error;
          
          if (!functionError && gymData && gymData.success) {
            gymCreated = true;
            console.log(`Gym creation succeeded on attempt ${attempt}`);
            break;
          } else {
            console.error(`Gym creation failed on attempt ${attempt}:`, functionError?.message || gymData?.error);
            if (attempt < maxRetries) {
              const delay = Math.pow(2, attempt - 1) * 2000; // Exponential backoff: 2s, 4s, 8s
              console.log(`Retrying in ${delay}ms...`);
              await new Promise(resolve => setTimeout(resolve, delay));
            }
          }
        } catch (error: any) {
          console.error(`Gym creation attempt ${attempt} error:`, error.message);
          functionError = error;
          if (attempt < maxRetries) {
            const delay = Math.pow(2, attempt - 1) * 2000; // Exponential backoff: 2s, 4s, 8s
            console.log(`Retrying in ${delay}ms...`);
            await new Promise(resolve => setTimeout(resolve, delay));
          }
        }
      }
      
      if (!gymCreated || !gymData || !gymData.success) {
        const errorMessage = functionError?.message || gymData?.error || "Failed to create gym after multiple attempts";
        console.error("All gym creation attempts failed:", errorMessage);
        
        // Fallback: Always set gym_id in user metadata using the pre-generated fallback ID
        console.log("Attempting fallback: setting gym_id in user metadata with fallback ID...");
        
        try {
          const { error: metadataError } = await supabase.auth.updateUser({
            data: { 
              gym_id: fallbackGymId,
              first_name: values.first_name,
              last_name: values.last_name,
              role: 'admin',
              gym_name: values.gym_name
            }
          });
          
          if (!metadataError) {
            console.log("Fallback metadata update successful, continuing with partial setup");
            gymData = { gym_id: fallbackGymId, success: true };
            
            // Try to create a basic gym record as fallback
            try {
              const { error: gymInsertError } = await supabase
                .from('gyms')
                .insert({
                  id: fallbackGymId,
                  name: values.gym_name,
                  signup_code: staffSignupCode,
                  parent_signup_code: parentSignupCode,
                  created_by: authData.user.id
                });
              
              if (!gymInsertError) {
                console.log("Basic gym record created successfully as fallback");
                toast({ 
                  title: 'Account created successfully', 
                  description: `Your gym "${values.gym_name}" has been created using fallback method.`
                });
              } else {
                console.error("Failed to create basic gym record:", gymInsertError);
                toast({ 
                  title: 'Partial setup completed', 
                  description: 'Account created but gym setup incomplete. Please contact support.',
                  variant: 'destructive'
                });
              }
            } catch (gymInsertError) {
              console.error("Error creating basic gym record:", gymInsertError);
            }
          } else {
            console.error("Fallback metadata update failed:", metadataError);
            throw new Error(`Gym creation failed and metadata fallback failed: ${errorMessage}`);
          }
        } catch (fallbackError: any) {
          console.error("Complete fallback failed:", fallbackError);
          throw new Error(`All fallback methods failed: ${errorMessage}`);
        }
        
        if (!gymData || !gymData.success) {
          throw new Error(errorMessage);
        }
      }
      
      const finalGymId = gymData.gym_id || fallbackGymId;
      console.log("Gym created successfully with ID:", finalGymId);
      console.log("Staff signup code set:", staffSignupCode);
      console.log("Parent signup code set:", parentSignupCode);

      // Store gym_id in localStorage as fallback
      localStorage.setItem('signupGymId', finalGymId);
      console.log("Stored gym_id in localStorage:", finalGymId);

      console.log("Signing in with new account...");
      const { data: loginData, error: loginError } = await Promise.race([
        supabase.auth.signInWithPassword({
          email: values.email,
          password: values.password,
        }),
        new Promise<never>((_, reject) => 
          setTimeout(() => reject(new Error("Login after signup timed out after 10 seconds")), 10000)
        )
      ]);
      
      if (loginError) {
        console.error("Login error:", loginError);
        throw loginError;
      }
      
      console.log("Login successful, updating user metadata with gym_id...");
      
      // Update user metadata with gym_id (always use finalGymId)
      const { error: updateError } = await supabase.auth.updateUser({
        data: { 
          gym_id: finalGymId,
          first_name: values.first_name,
          last_name: values.last_name,
          role: 'admin',
          gym_name: values.gym_name
        }
      });
      
      if (updateError) {
        console.error("Metadata update failed:", updateError);
        throw updateError;
      }
      console.log("Metadata update initiated, polling for confirmation...");

      // Delay profile initialization until metadata is confirmed
      setAuthLoading(true);
      let confirmed = false;
      let attempts = 0;
      const maxAttempts = 10;

      while (attempts < maxAttempts && !confirmed) {
        console.log(`Polling for metadata confirmation, attempt ${attempts + 1}/${maxAttempts}`);

        const { data: refreshedSession } = await supabase.auth.getSession();
        if (refreshedSession?.session?.user?.user_metadata?.gym_id === finalGymId) {
          confirmed = true;
          console.log(`Metadata confirmed after ${attempts + 1} attempts`);
          // Immediately set profile with confirmed metadata
          setProfile({ 
            id: authData.user.id,
            first_name: refreshedSession.session.user.user_metadata.first_name || '',
            last_name: refreshedSession.session.user.user_metadata.last_name || '',
            role: refreshedSession.session.user.user_metadata.role || 'admin',
            avatar_url: null,
            gym_id: finalGymId
          });
        } else {
          attempts++;
          const delay = 1000 * Math.pow(2, Math.floor(attempts / 2));
          console.log(`Metadata not confirmed yet, retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }

      setAuthLoading(false);
      if (!confirmed) {
        console.warn("Metadata polling failed, attempting database fallback...");
        try {
          const { data: dbProfile, error: insertError } = await supabase
            .from('users')
            .select('*')
            .eq('id', authData.user.id)
            .single();

          if (insertError) {
            console.error("Database fallback failed:", insertError);
            throw new Error('Failed to confirm metadata and database fetch failed. Please try again.');
          }

          setProfile(dbProfile);
          console.log("Database fallback successful, profile set:", dbProfile);
          toast({ 
            title: 'Account Created', 
            description: 'Account created successfully using database fallback.',
          });
        } catch (fallbackError) {
          console.error("Complete fallback failed:", fallbackError);
          throw new Error('Failed to confirm metadata update after 10 attempts. Please try again.');
        }
      }
      
      console.log("Login successful, checking subscription status...");
      
      // Check subscription status after successful signup and login
      const hasActiveSubscription = await checkSubscriptionStatus(authData.user.id);
      
      const elapsedTime = Date.now() - startTime;
      if (elapsedTime < minimumLoadingDuration) {
        await new Promise(resolve => setTimeout(resolve, minimumLoadingDuration - elapsedTime));
      }
      
      toast({ 
        title: 'Account created successfully', 
        description: `Your gym "${values.gym_name}" has been created with staff and parent signup enabled!` 
      });
      
      // Redirect based on subscription status
      if (hasActiveSubscription) {
        console.log("User has active subscription, redirecting to dashboard");
        navigate('/dashboard');
      } else {
        console.log("User has no active subscription, redirecting to subscribe page");
        navigate('/admin/subscribe');
      }
      
    } catch (error: any) {
      console.error("Signup error:", error);
      setAuthLoading(false); // Ensure loading is cleared on error
      toast({ 
        title: 'Registration failed', 
        description: error.message || 'There was a problem creating your account.', 
        variant: 'destructive' 
      });
    } finally {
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
            <CardTitle className="text-2xl text-center">Admin Sign Up</CardTitle>
            <CardDescription className="text-center">
              Create a new gym administrator account
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...signupForm}>
              <form onSubmit={signupForm.handleSubmit(handleSignup)} className="space-y-4">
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
                <FormField
                  control={signupForm.control}
                  name="access_code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-1">
                        Beta Access Code
                        <span className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="Enter your beta access code" {...field} />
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
            
            <div className="mt-4 text-center">
              <Button variant="link" asChild>
                <Link to="/admin/login">Already have an account? Login here</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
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

export default AdminSignup;
