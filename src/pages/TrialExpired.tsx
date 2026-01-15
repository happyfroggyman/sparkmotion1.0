import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Clock, LogOut, Crown, CheckCircle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";

// Pro Plan price ID from Stripe
const PRO_PLAN_PRICE_ID = 'price_1SpeNK4Ra7PqeujuyPVYcZYx';

const TrialExpired = () => {
  const { toast } = useToast();
  const { signOut, user, session, profile } = useAuth();
  const navigate = useNavigate();
  const [loadingLogout, setLoadingLogout] = useState(false);
  const [loadingPro, setLoadingPro] = useState(false);

  const handleSubscribePro = async () => {
    if (!user || !session) {
      toast({
        title: 'Authentication Error',
        description: 'Please log in again to continue.',
        variant: 'destructive',
      });
      navigate('/login');
      return;
    }
    
    setLoadingPro(true);
    try {
      const gymId = profile?.gym_id || user.user_metadata?.gym_id || localStorage.getItem('signupGymId');
      
      if (!gymId) {
        throw new Error('Gym ID is missing. Please contact support.');
      }

      const requestBody = {
        priceId: PRO_PLAN_PRICE_ID,
        gymId: gymId,
      };
      
      console.log('Sending SparkMotion Pro subscription request:', requestBody);

      const { data, error } = await supabase.functions.invoke('create-sparkmotion-subscription', {
        body: requestBody,
        headers: {
          Authorization: `Bearer ${session.access_token}`,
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

      // Redirect to Stripe Checkout
      if (data?.checkout_url) {
        console.log('Redirecting to Stripe Checkout:', data.checkout_url);
        window.location.href = data.checkout_url;
      } else {
        throw new Error('No checkout URL returned from server');
      }
    } catch (error: any) {
      console.error('Error creating pro subscription:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to start pro subscription.',
        variant: 'destructive',
      });
      setLoadingPro(false);
    }
  };

  const handleLogout = async () => {
    setLoadingLogout(true);
    try {
      await signOut();
      toast({ 
        title: "Success", 
        description: "Logged out successfully.", 
        variant: "default" 
      });
      navigate('/login');
    } catch (error) {
      console.error('Logout error:', error);
      toast({ 
        title: "Error", 
        description: "Failed to log out. Please try again.", 
        variant: "destructive" 
      });
    } finally {
      setLoadingLogout(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        {/* Trial Expired Header */}
        <div className="text-center mb-6">
          <div className="flex justify-center mb-4">
            <div className="rounded-full bg-orange-100 dark:bg-orange-900/20 p-3">
              <Clock className="h-8 w-8 text-orange-600 dark:text-orange-400" />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-2">
            Trial Period Over
          </h1>
          <p className="text-muted-foreground">
            Your 14-day free trial has ended. Subscribe to Pro to continue using all SparkMotion features.
          </p>
        </div>

        {/* Pro Plan Card */}
        <Card className="relative border-primary mb-6">
          <div className="absolute -top-3 left-1/2 -translate-x-1/2">
            <span className="bg-primary text-primary-foreground px-3 py-1 text-sm font-medium rounded-full flex items-center gap-1">
              <Crown className="h-3 w-3" />
              Continue with Pro
            </span>
          </div>
          <CardHeader className="pt-8">
            <CardTitle className="text-2xl">Pro Plan</CardTitle>
            <div className="text-3xl font-bold">
              $250<span className="text-base font-normal text-muted-foreground">/month</span>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-primary" />
                <span>Unlimited students & classes</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-primary" />
                <span>Priority customer support</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-primary" />
                <span>Advanced analytics & reporting</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-primary" />
                <span>Payment processing integration</span>
              </div>
            </div>
            <Button 
              onClick={handleSubscribePro} 
              disabled={loadingPro}
              className="w-full"
              size="lg"
            >
              {loadingPro ? 'Processing...' : 'Subscribe to Pro'}
            </Button>
            <p className="text-sm text-muted-foreground text-center">
              Cancel anytime
            </p>
          </CardContent>
        </Card>

        {/* Footer Actions */}
        <div className="space-y-3 text-center">
          <Button 
            onClick={handleLogout}
            variant="outline"
            className="w-full"
            size="lg"
            disabled={loadingLogout || loadingPro}
          >
            <LogOut className="h-4 w-4 mr-2" />
            {loadingLogout ? "Logging out..." : "Log Out"}
          </Button>
          
          <p className="text-xs text-muted-foreground">
            Need help? Contact our support team for assistance.
          </p>
        </div>
      </div>
    </div>
  );
};

export default TrialExpired;
