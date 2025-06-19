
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
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <p className="font-medium">Current Plan</p>
                  {subscriptionInfo.status === 'trialing' ? (
                    <Badge variant="outline" className="text-orange-600 border-orange-200">
                      <Crown className="h-3 w-3 mr-1" />
                      Free Trial
                    </Badge>
                  ) : (
                    <Badge variant="default">
                      <Crown className="h-3 w-3 mr-1" />
                      Premium
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground">
                  {subscriptionInfo.plan?.charAt(0).toUpperCase() + subscriptionInfo.plan?.slice(1) || 'Premium'} Plan
                </p>
              </div>
              
              {subscriptionInfo.status === 'trialing' && (
                <Button onClick={handleUpgrade} className="bg-orange-600 hover:bg-orange-700">
                  Upgrade to Premium
                </Button>
              )}
            </div>

            {subscriptionInfo.status === 'trialing' && subscriptionInfo.daysLeft !== undefined && (
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="h-4 w-4 text-orange-600" />
                  <p className="font-medium text-orange-800">Trial Period</p>
                </div>
                <p className="text-sm text-orange-700">
                  Your free trial ends in <strong>{subscriptionInfo.daysLeft} day{subscriptionInfo.daysLeft !== 1 ? 's' : ''}</strong>
                </p>
                {subscriptionInfo.trial_end && (
                  <p className="text-xs text-orange-600 mt-1">
                    Trial ends on {new Date(subscriptionInfo.trial_end).toLocaleDateString()}
                  </p>
                )}
              </div>
            )}

            {subscriptionInfo.status === 'active' && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Crown className="h-4 w-4 text-green-600" />
                  <p className="font-medium text-green-800">Premium Subscription</p>
                </div>
                <p className="text-sm text-green-700">
                  You have full access to all premium features
                </p>
              </div>
            )}

            <div className="space-y-2">
              <h4 className="font-medium">Subscription Features</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Unlimited students and classes</li>
                <li>• Advanced reporting and analytics</li>
                <li>• Custom branding options</li>
                <li>• Priority customer support</li>
                <li>• Payment processing integration</li>
              </ul>
            </div>
          </div>
        ) : (
          <div className="text-center py-6">
            <p className="text-muted-foreground mb-4">No active subscription found</p>
            <Button onClick={handleUpgrade}>
              Start Free Trial
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
