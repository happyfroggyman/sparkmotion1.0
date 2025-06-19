
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

interface SubscriptionInfo {
  status: 'active' | 'trialing' | null;
  plan: string | null;
  trial_end: string | null;
  daysLeft?: number;
}

export const useSubscriptionInfo = () => {
  const { user, profile } = useAuth();
  const [subscriptionInfo, setSubscriptionInfo] = useState<SubscriptionInfo>({
    status: null,
    plan: null,
    trial_end: null
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSubscriptionInfo = async () => {
      if (!user || !profile) {
        setLoading(false);
        return;
      }

      const userRole = profile?.role || user?.user_metadata?.role;
      
      if (userRole !== 'admin') {
        setLoading(false);
        return;
      }

      try {
        const { data: subscriptions, error } = await supabase
          .from('subscriptions')
          .select('status, plan, trial_end')
          .eq('user_id', user.id)
          .in('status', ['active', 'trialing']);

        if (error) {
          console.error('Error fetching subscription info:', error);
          setLoading(false);
          return;
        }

        if (subscriptions && subscriptions.length > 0) {
          const subscription = subscriptions[0];
          let daysLeft;
          
          if (subscription.status === 'trialing' && subscription.trial_end) {
            const trialEndDate = new Date(subscription.trial_end);
            const today = new Date();
            const timeDiff = trialEndDate.getTime() - today.getTime();
            daysLeft = Math.ceil(timeDiff / (1000 * 3600 * 24));
            daysLeft = Math.max(0, daysLeft); // Ensure non-negative
          }

          setSubscriptionInfo({
            status: subscription.status as 'active' | 'trialing',
            plan: subscription.plan,
            trial_end: subscription.trial_end,
            daysLeft
          });
        }
      } catch (error) {
        console.error('Error fetching subscription info:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchSubscriptionInfo();
  }, [user, profile]);

  return { subscriptionInfo, loading };
};
