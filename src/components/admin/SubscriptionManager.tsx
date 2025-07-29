import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { CreditCard, CheckCircle, AlertCircle, Calendar, DollarSign } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { format } from "date-fns";

interface SubscriptionInfo {
  subscription_id?: string;
  status?: string;
  plan?: string;
  current_period_end?: number;
  cancel_at_period_end?: boolean;
}

export function SubscriptionManager() {
  const [isLoading, setIsLoading] = useState(false);
  const [subscriptionInfo, setSubscriptionInfo] = useState<SubscriptionInfo | null>(null);
  const [hasSubscription, setHasSubscription] = useState(false);
  const { toast } = useToast();
  const { user, profile } = useAuth();

  useEffect(() => {
    checkSubscriptionStatus();
  }, [profile?.gym_id]);

  const checkSubscriptionStatus = async () => {
    if (!profile?.gym_id) return;

    try {
      const { data, error } = await supabase
        .from('subscriptions')
        .select('stripe_subscription_id, status, plan')
        .eq('gym_id', profile.gym_id)
        .eq('user_id', user?.id)
        .in('status', ['active', 'trialing'])
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data?.stripe_subscription_id) {
        setHasSubscription(true);
        setSubscriptionInfo({
          subscription_id: data.stripe_subscription_id,
          status: data.status,
          plan: data.plan || "SparkMotion Pro",
        });
      } else {
        setHasSubscription(false);
        setSubscriptionInfo(null);
      }
    } catch (error: any) {
      console.error("Error checking subscription status:", error.message);
    }
  };

  const handleSubscribe = async (priceId: string) => {
    if (!profile?.gym_id) {
      toast({
        title: "Error",
        description: "Gym information not found",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);
    try {
      // Get session token
      const { data: sessionData } = await supabase.auth.getSession();
      const sessionToken = sessionData.session?.access_token;

      if (!sessionToken) {
        throw new Error('Not authenticated');
      }

      // Create SparkMotion subscription
      const { data, error } = await supabase.functions.invoke('create-sparkmotion-subscription', {
        body: JSON.stringify({ 
          priceId,
          gymId: profile.gym_id
        }),
        headers: {
          Authorization: `Bearer ${sessionToken}`
        }
      });
      
      if (error) {
        throw new Error(error.message || 'Failed to create subscription');
      }

      if (data.existing) {
        toast({
          title: "Subscription Active",
          description: "You already have an active subscription.",
          variant: "default"
        });
        checkSubscriptionStatus();
        return;
      }

      if (data.client_secret) {
        // Handle payment confirmation if needed
        toast({
          title: "Payment Required",
          description: "Please complete payment to activate your subscription.",
          variant: "default"
        });
      } else {
        toast({
          title: "Success!",
          description: "Your SparkMotion subscription has been activated.",
          variant: "default"
        });
        checkSubscriptionStatus();
      }
    } catch (error: any) {
      console.error("Subscription error:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to create subscription",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleManageSubscription = () => {
    // Redirect to customer portal for subscription management
    window.open('https://billing.stripe.com/p/login/test_...', '_blank');
  };

  const formatDate = (timestamp: number) => {
    return format(new Date(timestamp * 1000), "MMM d, yyyy");
  };

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-green-100 text-green-800">Active</Badge>;
      case 'trialing':
        return <Badge className="bg-blue-100 text-blue-800">Trial</Badge>;
      case 'canceled':
        return <Badge className="bg-red-100 text-red-800">Canceled</Badge>;
      default:
        return <Badge className="bg-gray-100 text-gray-800">Unknown</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            SparkMotion Subscription
          </CardTitle>
          <CardDescription>
            Manage your SparkMotion platform subscription
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {hasSubscription && subscriptionInfo ? (
            <div className="space-y-4">
              <Alert className="bg-green-50 border-green-200">
                <CheckCircle className="h-4 w-4" />
                <AlertTitle className="text-green-800">Subscription Active</AlertTitle>
                <AlertDescription className="text-green-700">
                  Your SparkMotion subscription is active and ready to use.
                </AlertDescription>
              </Alert>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <h4 className="font-medium">Current Plan</h4>
                  <p className="text-lg font-semibold">{subscriptionInfo.plan}</p>
                </div>
                
                <div className="space-y-2">
                  <h4 className="font-medium">Status</h4>
                  {getStatusBadge(subscriptionInfo.status)}
                </div>
              </div>

              {subscriptionInfo.current_period_end && (
                <div className="space-y-2">
                  <h4 className="font-medium">Next Billing Date</h4>
                  <p className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    {formatDate(subscriptionInfo.current_period_end)}
                  </p>
                </div>
              )}

              {subscriptionInfo.cancel_at_period_end && (
                <Alert className="bg-yellow-50 border-yellow-200">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle className="text-yellow-800">Subscription Ending</AlertTitle>
                  <AlertDescription className="text-yellow-700">
                    Your subscription will end on {subscriptionInfo.current_period_end ? formatDate(subscriptionInfo.current_period_end) : 'the current period end'}.
                  </AlertDescription>
                </Alert>
              )}

              <Separator />

              <div className="flex gap-4">
                <Button onClick={handleManageSubscription} variant="outline">
                  Manage Subscription
                </Button>
                <Button onClick={checkSubscriptionStatus} variant="ghost">
                  Refresh Status
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>No Active Subscription</AlertTitle>
                <AlertDescription>
                  Subscribe to SparkMotion Pro to unlock premium features and manage your gym operations efficiently.
                </AlertDescription>
              </Alert>

              <div className="space-y-4">
                <h3 className="font-semibold text-lg">SparkMotion Pro Features</h3>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    Unlimited student enrollment
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    Advanced reporting and analytics
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    Payment processing with Stripe Connect
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    Parent portal and communication tools
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    Inventory management and POS system
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    24/7 customer support
                  </li>
                </ul>
              </div>

              <Separator />

              <div className="space-y-4">
                <h3 className="font-semibold text-lg">Choose Your Plan</h3>
                
                <Card className="border-primary">
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle>SparkMotion Pro</CardTitle>
                        <CardDescription>Perfect for growing gymnastics schools</CardDescription>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold flex items-baseline">
                          <DollarSign className="h-5 w-5" />
                          29
                          <span className="text-sm font-normal text-muted-foreground">/month</span>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <Button 
                      onClick={() => handleSubscribe('price_1234567890')} // Replace with actual price ID
                      disabled={isLoading}
                      className="w-full"
                    >
                      {isLoading ? "Setting up..." : "Start Free Trial"}
                    </Button>
                    <p className="text-xs text-muted-foreground mt-2 text-center">
                      14-day free trial, then $29/month. Cancel anytime.
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}