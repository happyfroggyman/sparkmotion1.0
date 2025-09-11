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
  trial_end?: string;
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
      console.log('SubscriptionManager: Checking subscription status for gym:', profile.gym_id);
      
      const { data, error } = await supabase
        .from('subscriptions')
        .select('stripe_subscription_id, status, plan, trial_end')
        .eq('gym_id', profile.gym_id)
        .eq('user_id', user?.id)
        .in('status', ['active', 'trialing'])
        .maybeSingle(); // Use maybeSingle to handle no results gracefully

      if (error) {
        console.error('SubscriptionManager: Error checking subscription status:', error);
        setHasSubscription(false);
        setSubscriptionInfo(null);
        return;
      }

      if (data && (data.status === 'active' || data.status === 'trialing')) {
        console.log('SubscriptionManager: Found active subscription:', data);
        setHasSubscription(true);
        setSubscriptionInfo({
          subscription_id: data.stripe_subscription_id,
          status: data.status,
          plan: data.plan || "SparkMotion Pro",
          trial_end: data.trial_end,
        });
      } else {
        console.log('SubscriptionManager: No active subscription found');
        setHasSubscription(false);
        setSubscriptionInfo(null);
      }
    } catch (error: any) {
      console.error("SubscriptionManager: Error checking subscription status:", error.message);
      setHasSubscription(false);
      setSubscriptionInfo(null);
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
              {subscriptionInfo.status === 'trialing' ? (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <CheckCircle className="h-4 w-4 text-orange-600" />
                    <h4 className="font-medium">Active Beta Trial</h4>
                  </div>
                  {subscriptionInfo.trial_end && (
                    <p className="text-sm text-muted-foreground">
                      Trial ends: {new Date(subscriptionInfo.trial_end).toLocaleDateString()}
                    </p>
                  )}
                </div>
              ) : (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <h4 className="font-medium">Premium Subscription Active</h4>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    You have full access to all features
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div>
              <p className="text-muted-foreground">No active subscription found</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}