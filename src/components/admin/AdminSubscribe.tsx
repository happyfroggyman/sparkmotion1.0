
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { ArrowLeft, CheckCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

const AdminSubscribe = () => {
  const { user, session } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loadingTrial, setLoadingTrial] = useState(false);
  const [loadingMonthly, setLoadingMonthly] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate('/admin/login');
    }
  }, [user, navigate]);

  const handleSubscribeTrial = async () => {
    if (!user) return;
    
    setLoadingTrial(true);
    try {
      const userId = user.id;
      // Try multiple sources for gymId
      let gymId = user.user_metadata?.gym_id || localStorage.getItem('signupGymId');
      
      // If still no gymId, try to fetch from users table
      if (!gymId) {
        console.log('No gym_id in metadata or localStorage, fetching from users table...');
        const { data: userData, error: userError } = await supabase
          .from('users')
          .select('gym_id')
          .eq('id', userId)
          .single();
        
        if (!userError && userData?.gym_id) {
          gymId = userData.gym_id;
          console.log('Found gym_id in users table:', gymId);
        }
      }
      
      console.log('Starting free trial for user:', { userId, gymId });

      if (!userId) {
        throw new Error('User ID is missing');
      }

      if (!gymId) {
        throw new Error('Gym ID is missing. Please contact support or try signing up again.');
      }

      // Check for existing subscription first to prevent duplicates
      const { data: existingSubscription, error: fetchError } = await supabase
        .from('subscriptions')
        .select('status, plan')
        .eq('user_id', userId)
        .eq('gym_id', gymId)
        .maybeSingle();

      if (fetchError && fetchError.code !== 'PGRST116') {
        console.error('Error checking existing subscription:', fetchError);
        throw new Error(`Failed to check existing subscription: ${fetchError.message}`);
      }

      if (existingSubscription) {
        console.log('Existing subscription found:', existingSubscription);
        toast({
          title: 'Subscription Already Exists',
          description: `You already have a ${existingSubscription.status} subscription (${existingSubscription.plan}). Please contact support if you need assistance.`,
          variant: 'default',
        });
        
        // If they already have a valid subscription, redirect to dashboard
        if (existingSubscription.status === 'active' || existingSubscription.status === 'trialing') {
          navigate('/dashboard');
        }
        return;
      }

      // Create trial subscription directly in Supabase
      const trialEndDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      
      const subscriptionData = {
        user_id: userId,
        gym_id: gymId,
        stripe_subscription_id: null, // This is now allowed due to schema update
        status: 'trialing',
        plan: 'trial',
        trial_end: trialEndDate,
      };

      console.log('Inserting trial subscription:', subscriptionData);

      const { error: insertError } = await supabase
        .from('subscriptions')
        .insert(subscriptionData);

      if (insertError) {
        console.error('Error inserting trial subscription:', insertError);
        throw new Error(`Failed to create trial subscription: ${insertError.message}`);
      }

      console.log('Free trial activated successfully for user:', userId);
      
      toast({
        title: 'Trial Started!',
        description: 'Your 7-day free trial has been activated.',
      });

      // Redirect to dashboard after trial activation
      navigate('/dashboard');
    } catch (error: any) {
      console.error('Error creating trial subscription:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to start trial subscription.',
        variant: 'destructive',
      });
    } finally {
      setLoadingTrial(false);
    }
  };

  const handleSubscribeMonthly = async () => {
    if (!user) return;
    
    setLoadingMonthly(true);
    try {
      const gymId = user.user_metadata?.gym_id || localStorage.getItem('signupGymId');
      
      if (!gymId) {
        throw new Error('Gym ID is missing. Please contact support or try signing up again.');
      }

      const requestBody = {
        priceId: 'price_1RqaPYFv0oDpW4DdI0ZzalBr', // Price ID for product prod_Sm8g3ckr8fdeqQ
        gymId: gymId,
      };
      
      console.log('Sending SparkMotion subscription request:', requestBody);

      const { data, error } = await supabase.functions.invoke('create-sparkmotion-subscription', {
        body: requestBody,
        headers: {
          Authorization: `Bearer ${session?.access_token}`,
        },
      });

      if (error) {
        console.error('Edge function error:', error);
        throw new Error(`Failed to create subscription: ${error.message}`);
      }

      console.log('Edge function response:', data);

      if (data?.error) {
        throw new Error(data.error);
      }

      if (data?.existing) {
        toast({
          title: 'Subscription Already Active',
          description: 'You already have an active subscription.',
          variant: 'default',
        });
        navigate('/dashboard');
        return;
      }

      // Open Stripe Checkout in a new window to bypass iframe restrictions
      if (data?.checkout_url) {
        console.log('Opening Checkout in new window:', data.checkout_url);
        window.open(data.checkout_url, '_blank', 'noopener,noreferrer');
        toast({
          title: 'Checkout Opened',
          description: 'Please complete your payment in the new window.',
        });
        setLoadingMonthly(false);
      } else {
        throw new Error('No checkout URL returned from server');
      }
    } catch (error: any) {
      console.error('Error creating monthly subscription:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to start monthly subscription.',
        variant: 'destructive',
      });
      setLoadingMonthly(false);
    }
    // Note: We don't reset loading state on success because we're redirecting to Stripe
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
      
      {/* Subscription Container */}
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-4xl">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold mb-4">Choose Your Plan</h1>
            <p className="text-lg text-muted-foreground">
              Get started with SparkMotion's powerful gym management features
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 gap-6">
            {/* Trial Plan */}
            <Card className="relative">
              <CardHeader>
                <CardTitle className="text-2xl">7-Day Free Trial</CardTitle>
                <div className="text-3xl font-bold">
                  $0<span className="text-base font-normal text-muted-foreground">/week</span>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span>Complete gym management system</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span>Student enrollment & tracking</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span>Class scheduling & management</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span>Parent portal access</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span>Progress tracking & reports</span>
                  </div>
                </div>
                <Button 
                  onClick={handleSubscribeTrial} 
                  disabled={loadingTrial}
                  className="w-full bg-green-600 hover:bg-green-700"
                >
                  {loadingTrial ? 'Processing...' : 'Start Free Trial'}
                </Button>
                <p className="text-sm text-muted-foreground text-center">
                  No credit card required
                </p>
              </CardContent>
            </Card>

            {/* Monthly Plan */}
            <Card>
              <CardHeader>
                <CardTitle className="text-2xl">Monthly Plan</CardTitle>
                <div className="text-3xl font-bold">
                  $250<span className="text-base font-normal text-muted-foreground">/month</span>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-blue-500" />
                    <span>Everything in Free Trial</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-blue-500" />
                    <span>Unlimited students & classes</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-blue-500" />
                    <span>Advanced reporting & analytics</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-blue-500" />
                    <span>Priority customer support</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-blue-500" />
                    <span>API access & integrations</span>
                  </div>
                </div>
                <Button 
                  onClick={handleSubscribeMonthly} 
                  disabled={loadingMonthly}
                  className="w-full"
                >
                  {loadingMonthly ? 'Processing...' : 'Subscribe Monthly'}
                </Button>
                <p className="text-sm text-muted-foreground text-center">
                  Billed monthly
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="mt-8 text-center">
            <p className="text-sm text-muted-foreground">
              After subscribing, you'll be redirected to the admin dashboard to start managing your gym.
            </p>
          </div>
        </div>
      </div>
      
      {/* Footer */}
      <footer className="border-t py-6">
        <div className="container mx-auto text-center text-sm text-muted-foreground">
          © 2023 SparkMotion. All rights reserved.
        </div>
      </footer>
    </div>
  );
};

export default AdminSubscribe;
