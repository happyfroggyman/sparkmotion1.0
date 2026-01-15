import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useSubscriptionInfo } from '@/hooks/useSubscriptionInfo';
import { useNavigate } from 'react-router-dom';
import { Crown, Calendar, CreditCard, Clock, AlertTriangle, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

export function SubscriptionSettings() {
  const { subscriptionInfo, loading, refetch } = useSubscriptionInfo();
  const navigate = useNavigate();
  const [isCancelling, setIsCancelling] = useState(false);
  const [isReactivating, setIsReactivating] = useState(false);

  const handleUpgrade = () => {
    navigate('/admin/subscribe');
  };

  const handleCancelSubscription = async () => {
    setIsCancelling(true);
    try {
      const { data, error } = await supabase.functions.invoke('cancel-sparkmotion-subscription', {
        body: { reactivate: false }
      });

      if (error) throw error;

      toast.success('Subscription will be cancelled at the end of your billing period');
      refetch();
    } catch (error) {
      console.error('Error cancelling subscription:', error);
      toast.error('Failed to cancel subscription. Please try again.');
    } finally {
      setIsCancelling(false);
    }
  };

  const handleReactivateSubscription = async () => {
    setIsReactivating(true);
    try {
      const { data, error } = await supabase.functions.invoke('cancel-sparkmotion-subscription', {
        body: { reactivate: true }
      });

      if (error) throw error;

      toast.success('Subscription reactivated successfully!');
      refetch();
    } catch (error) {
      console.error('Error reactivating subscription:', error);
      toast.error('Failed to reactivate subscription. Please try again.');
    } finally {
      setIsReactivating(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  // Calculate progress for the billing cycle
  const getProgressPercentage = () => {
    if (!subscriptionInfo.current_period_start || !subscriptionInfo.current_period_end) {
      return 0;
    }
    const start = new Date(subscriptionInfo.current_period_start).getTime();
    const end = new Date(subscriptionInfo.current_period_end).getTime();
    const now = Date.now();
    const total = end - start;
    const elapsed = now - start;
    return Math.min(100, Math.max(0, (elapsed / total) * 100));
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Subscription
          </CardTitle>
          <CardDescription>Loading subscription information...</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  // Cancellation pending state
  if (subscriptionInfo.status && subscriptionInfo.cancel_at_period_end) {
    return (
      <Card className="border-orange-200 bg-orange-50/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-orange-600" />
            Subscription Ending
          </CardTitle>
          <CardDescription>
            Your subscription will end soon
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="border-orange-500 text-orange-700">
                Cancelling
              </Badge>
              <span className="text-sm font-medium">SparkMotion Pro</span>
            </div>
            
            {subscriptionInfo.current_period_end && (
              <p className="text-sm text-muted-foreground">
                Your subscription will end on <span className="font-medium">{formatDate(subscriptionInfo.current_period_end)}</span>
              </p>
            )}
            
            {subscriptionInfo.daysLeft !== undefined && (
              <div className="flex items-center gap-2 text-sm">
                <Clock className="h-4 w-4 text-orange-600" />
                <span>{subscriptionInfo.daysLeft} days of access remaining</span>
              </div>
            )}
          </div>

          <p className="text-sm text-muted-foreground">
            You'll continue to have full access to all features until your subscription ends.
          </p>

          <Button 
            onClick={handleReactivateSubscription} 
            disabled={isReactivating}
            className="w-full"
          >
            {isReactivating ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Reactivating...
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4 mr-2" />
                Reactivate Subscription
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CreditCard className="h-5 w-5" />
          Subscription
        </CardTitle>
        <CardDescription>
          Manage your subscription and billing
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {subscriptionInfo.status ? (
          <div className="space-y-4">
            {/* Status and Plan */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Crown className="h-4 w-4 text-primary" />
                <span className="font-medium">SparkMotion Pro</span>
              </div>
              <Badge variant={subscriptionInfo.status === 'active' ? 'default' : 'secondary'}>
                {subscriptionInfo.status === 'trialing' ? 'Trial' : 'Active'}
              </Badge>
            </div>

            {/* Trial Info */}
            {subscriptionInfo.status === 'trialing' && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <Clock className="h-4 w-4 text-orange-600" />
                  <span>Trial ends in {subscriptionInfo.daysLeft} days</span>
                </div>
                {subscriptionInfo.trial_end && (
                  <p className="text-sm text-muted-foreground">
                    Trial ends: {formatDate(subscriptionInfo.trial_end)}
                  </p>
                )}
              </div>
            )}

            {/* Active Subscription Info */}
            {subscriptionInfo.status === 'active' && subscriptionInfo.current_period_end && (
              <div className="space-y-3">
                {/* Days until renewal */}
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4 text-primary" />
                  <span>
                    Renews in <span className="font-medium">{subscriptionInfo.daysLeft}</span> days
                  </span>
                </div>

                {/* Next billing date */}
                <p className="text-sm text-muted-foreground">
                  Next billing: {formatDate(subscriptionInfo.current_period_end)}
                </p>

                {/* Progress bar */}
                <div className="space-y-1">
                  <Progress value={getProgressPercentage()} className="h-2" />
                  <p className="text-xs text-muted-foreground text-right">
                    {Math.round(getProgressPercentage())}% of billing cycle
                  </p>
                </div>
              </div>
            )}

            {/* Cancel Subscription Button */}
            {subscriptionInfo.stripe_subscription_id && (
              <div className="pt-4 border-t">
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" className="text-destructive hover:text-destructive">
                      Cancel Subscription
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Cancel your subscription?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Your subscription will remain active until the end of your current billing period
                        {subscriptionInfo.current_period_end && (
                          <span className="font-medium"> ({formatDate(subscriptionInfo.current_period_end)})</span>
                        )}
                        . After that, you'll lose access to premium features. You can reactivate anytime before then.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Keep Subscription</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={handleCancelSubscription}
                        disabled={isCancelling}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        {isCancelling ? 'Cancelling...' : 'Yes, Cancel'}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-6 space-y-4">
            <p className="text-muted-foreground">No active subscription found</p>
            <Button onClick={handleUpgrade}>
              <Crown className="h-4 w-4 mr-2" />
              Subscribe to Pro
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
