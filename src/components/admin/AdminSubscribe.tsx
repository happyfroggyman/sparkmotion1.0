
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { ArrowLeft, CheckCircle } from 'lucide-react';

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
      const response = await fetch('/functions/v1/create-subscription', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify({
          userId: user.id,
          gymId: user.user_metadata?.gym_id,
          plan: 'trial',
          trialPeriodDays: 7,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to create subscription: ${response.status}, ${errorText}`);
      }

      const { url } = await response.json();
      if (url) {
        window.location.href = url;
      } else {
        throw new Error('No checkout URL returned');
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
      const response = await fetch('/functions/v1/create-subscription', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify({
          userId: user.id,
          gymId: user.user_metadata?.gym_id,
          plan: 'monthly',
          amount: 25000, // $250 in cents
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to create subscription: ${response.status}, ${errorText}`);
      }

      const { url } = await response.json();
      if (url) {
        window.location.href = url;
      } else {
        throw new Error('No checkout URL returned');
      }
    } catch (error: any) {
      console.error('Error creating monthly subscription:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to start monthly subscription.',
        variant: 'destructive',
      });
    } finally {
      setLoadingMonthly(false);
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
              <div className="absolute top-4 right-4">
                <span className="bg-green-100 text-green-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                  Popular
                </span>
              </div>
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
                  No credit card required • Cancel anytime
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
                  Billed monthly • Cancel anytime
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
