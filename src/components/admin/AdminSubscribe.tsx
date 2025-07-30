
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { ArrowLeft, CheckCircle, AlertTriangle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

const AdminSubscribe = () => {
  const { user, session } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loadingTrial, setLoadingTrial] = useState(false);
  const [stripeError, setStripeError] = useState<string | null>(null);
  const [stripeLoaded, setStripeLoaded] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate('/admin/login');
      return;
    }

    // Log debugging information
    console.log('AdminSubscribe loaded for user:', {
      userId: user.id,
      email: user.email,
      userAgent: navigator.userAgent,
      domain: window.location.hostname,
      pricingTableId: 'prctbl_1RqbOAFv0oDpW4DdN12ea1cn',
      publishableKey: 'pk_test_51RRNaiFv0oDpW4DdqIRzfOYWNFnQRvAhpihO1PQkdmitds2mBxnpSYsgCp5u0yk8sXaxqiW59gaBtSWzIzVELUO300ijUVg9wS'
    });

    // Check if Stripe script is loaded
    const checkStripeScript = () => {
      if (window.customElements && window.customElements.get('stripe-pricing-table')) {
        console.log('Stripe pricing table custom element is available');
        setStripeLoaded(true);
      } else {
        console.warn('Stripe pricing table custom element not found');
        // Try again after a short delay
        setTimeout(checkStripeScript, 1000);
      }
    };

    checkStripeScript();

    // Add error listeners for Stripe pricing table
    const handleStripeError = (event: any) => {
      console.error('Stripe pricing table error:', event);
      setStripeError('Failed to load payment options. Please try refreshing the page.');
      toast({
        title: 'Payment Error',
        description: 'Unable to load payment options. Please refresh the page or contact support.',
        variant: 'destructive',
      });
    };

    // Listen for global errors that might be from Stripe
    const handleGlobalError = (event: ErrorEvent) => {
      console.error('Global error event:', event);
      if (event.error && event.error.message && event.error.message.includes('stripe')) {
        handleStripeError(event);
      }
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      console.error('Unhandled promise rejection:', event);
      if (event.reason && event.reason.message && 
          (event.reason.message.includes('stripe') || event.reason.message.includes('DOMException'))) {
        handleStripeError(event);
      }
    };

    window.addEventListener('error', handleGlobalError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    return () => {
      window.removeEventListener('error', handleGlobalError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, [user, navigate, toast]);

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

            {/* Stripe Pricing Table */}
            <Card>
              <CardHeader>
                <CardTitle className="text-2xl">Monthly Plan</CardTitle>
                <p className="text-muted-foreground">
                  Choose from our flexible pricing options
                </p>
              </CardHeader>
              <CardContent>
                {stripeError ? (
                  <div className="text-center py-8 space-y-4">
                    <AlertTriangle className="h-12 w-12 text-destructive mx-auto" />
                    <p className="text-destructive">{stripeError}</p>
                    <Button 
                      onClick={() => {
                        setStripeError(null);
                        setStripeLoaded(false);
                        window.location.reload();
                      }} 
                      variant="outline"
                    >
                      Refresh Page
                    </Button>
                  </div>
                ) : (
                  <div className="min-h-[300px] relative">
                    <stripe-pricing-table
                      pricing-table-id="prctbl_1RqbOAFv0oDpW4DdN12ea1cn"
                      publishable-key="pk_test_51RRNaiFv0oDpW4DdqIRzfOYWNFnQRvAhpihO1PQkdmitds2mBxnpSYsgCp5u0yk8sXaxqiW59gaBtSWzIzVELUO300ijUVg9wS"
                      client-reference-id={user?.id}
                      customer-email={user?.email}
                      onload={() => {
                        console.log('✅ Stripe pricing table loaded successfully for user:', user?.id);
                        setStripeLoaded(true);
                        setStripeError(null);
                      }}
                      onerror={(event) => {
                        console.error('❌ Stripe pricing table error:', event);
                        setStripeError('Failed to load pricing table. Please check your connection and try again.');
                      }}
                    />
                    {!stripeLoaded && !stripeError && (
                      <div className="absolute inset-0 flex items-center justify-center bg-background/50">
                        <div className="text-center">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
                          <p className="text-muted-foreground">Loading payment options...</p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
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
