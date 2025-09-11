
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { ArrowLeft, CheckCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

const AdminSubscribe = () => {
  const { user, session, profile } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loadingTrial, setLoadingTrial] = useState(false);
  const [loadingMonthly, setLoadingMonthly] = useState(false);

  useEffect(() => {
    if (!user || !session) {
      navigate('/admin/login');
    }
  }, [user, session, navigate]);

  const handleSubscribeTrial = async () => {
    if (!user || !session) {
      toast({
        title: 'Authentication Error',
        description: 'Please log in again to continue.',
        variant: 'destructive',
      });
      navigate('/admin/login');
      return;
    }
    
    setLoadingTrial(true);
    try {
      // Get gymId from profile first, then metadata, then localStorage
      let gymId = profile?.gym_id || user.user_metadata?.gym_id || localStorage.getItem('signupGymId');
      
      if (!gymId) {
        throw new Error('Gym ID is missing. Please contact support or try signing up again.');
      }

      console.log('Starting free trial for user:', { userId: user.id, gymId });

      // Use the edge function to create trial subscription with proper auth context
      const { data, error } = await supabase.functions.invoke('create-trial-subscription', {
        body: { gymId },
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (error) {
        console.error('Edge function error:', error);
        throw new Error(`Failed to create trial subscription: ${error.message}`);
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      if (data?.existing) {
        console.log('Existing subscription found:', data.subscription);
        toast({
          title: 'Subscription Already Exists',
          description: `You already have a ${data.subscription.status} subscription.`,
          variant: 'default',
        });
        navigate('/dashboard');
        return;
      }

      if (data?.success && data?.subscription) {
        console.log('Trial subscription created successfully:', data.subscription);
        
        toast({
          title: 'Trial Started!',
          description: 'Your 14-day free trial has been activated.',
        });

        // Poll for subscription to be visible before redirecting
        let pollAttempts = 0;
        const maxPolls = 10;
        const pollInterval = 300;
        
        const pollForSubscription = async () => {
          try {
            const { data: subData } = await supabase
              .from('subscriptions')
              .select('status, plan')
              .eq('user_id', user.id)
              .order('created_at', { ascending: false })
              .limit(1)
              .maybeSingle();
            
            if (subData && (subData.status === 'trialing' || subData.status === 'active')) {
              console.log('Subscription confirmed in database, redirecting to dashboard');
              navigate('/dashboard');
              return;
            }
            
            pollAttempts++;
            if (pollAttempts < maxPolls) {
              setTimeout(pollForSubscription, pollInterval);
            } else {
              console.log('Max poll attempts reached, redirecting anyway');
              navigate('/dashboard');
            }
          } catch (error) {
            console.error('Error polling for subscription:', error);
            // If polling fails, still redirect after a brief delay
            setTimeout(() => navigate('/dashboard'), 1000);
          }
        };
        
        // Start polling after a brief initial delay
        setTimeout(pollForSubscription, 200);
      } else {
        throw new Error('Unexpected response from server');
      }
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
          
          <div className="flex justify-center">
            {/* Trial Plan */}
            <Card className="relative max-w-md w-full">
              <CardHeader>
                <CardTitle className="text-2xl">Beta Tester</CardTitle>
                <div className="text-3xl font-bold">
                  $0<span className="text-base font-normal text-muted-foreground"> for 14 days</span>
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
