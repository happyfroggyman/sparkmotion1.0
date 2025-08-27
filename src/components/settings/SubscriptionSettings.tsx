
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useSubscriptionInfo } from '@/hooks/useSubscriptionInfo';
import { useNavigate } from 'react-router-dom';
import { Crown, Calendar, CreditCard, Clock } from 'lucide-react';

export function SubscriptionSettings() {
  const { subscriptionInfo, loading } = useSubscriptionInfo();
  const navigate = useNavigate();

  const handleUpgrade = () => {
    navigate('/admin/subscribe');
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
            {subscriptionInfo.status === 'trialing' && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Crown className="h-4 w-4 text-orange-600" />
                  <p className="font-medium">Active Beta Trial</p>
                </div>
                {subscriptionInfo.trial_end && (
                  <p className="text-sm text-muted-foreground">
                    Trial ends: {new Date(subscriptionInfo.trial_end).toLocaleDateString()}
                  </p>
                )}
              </div>
            )}

            {subscriptionInfo.status === 'active' && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Crown className="h-4 w-4 text-green-600" />
                  <p className="font-medium">Premium Subscription Active</p>
                </div>
                <p className="text-sm text-muted-foreground">
                  You have full access to all features
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-6">
            <p className="text-muted-foreground">No active subscription found</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
