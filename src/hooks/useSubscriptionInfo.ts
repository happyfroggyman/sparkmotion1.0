import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

interface SubscriptionInfo {
  status: 'active' | 'trialing' | 'canceled' | null;
  plan: string | null;
  trial_end: string | null;
  daysLeft?: number;
  current_period_end?: string | null;
  current_period_start?: string | null;
  cancel_at_period_end?: boolean;
  stripe_subscription_id?: string | null;
}

export const useSubscriptionInfo = () => {
  const { user, profile } = useAuth();
  const [subscriptionInfo, setSubscriptionInfo] = useState<SubscriptionInfo>({
    status: null,
    plan: null,
    trial_end: null
  });
  const [loading, setLoading] = useState(true);
  const hasSynced = useRef(false);

  const syncSubscriptionPeriods = async () => {
    try {
      console.log('Syncing subscription periods from Stripe...');
      const { data, error } = await supabase.functions.invoke('sync-subscription-periods');
      
      if (error) {
        console.error('Error syncing subscription:', error);
        return false;
      }
      
      console.log('Subscription sync result:', data);
      return data?.synced === true;
    } catch (error) {
      console.error('Failed to sync subscription periods:', error);
      return false;
    }
  };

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
          .select('status, plan, trial_end, current_period_end, current_period_start, cancel_at_period_end, stripe_subscription_id')
          .eq('user_id', user.id)
          .in('status', ['active', 'trialing']);

        if (error) {
          console.error('Error fetching subscription info:', error);
          setLoading(false);
          return;
        }

        if (subscriptions && subscriptions.length > 0) {
          const subscription = subscriptions[0];
          
          // Check if we need to sync from Stripe (missing period data but has stripe_subscription_id)
          if (!subscription.current_period_end && subscription.stripe_subscription_id && !hasSynced.current) {
            hasSynced.current = true;
            console.log('Missing period data, triggering sync...');
            const synced = await syncSubscriptionPeriods();
            if (synced) {
              // Refetch after sync
              const { data: refreshedSubs } = await supabase
                .from('subscriptions')
                .select('status, plan, trial_end, current_period_end, current_period_start, cancel_at_period_end, stripe_subscription_id')
                .eq('user_id', user.id)
                .in('status', ['active', 'trialing']);
              
              if (refreshedSubs && refreshedSubs.length > 0) {
                const refreshedSub = refreshedSubs[0];
                updateSubscriptionState(refreshedSub);
                setLoading(false);
                return;
              }
            }
          }
          
          updateSubscriptionState(subscription);
        }
      } catch (error) {
        console.error('Error fetching subscription info:', error);
      } finally {
        setLoading(false);
      }
    };

    const updateSubscriptionState = (subscription: any) => {
      let daysLeft: number | undefined;
      
      // Calculate days left based on current_period_end (for active subs) or trial_end (for trials)
      const endDate = subscription.status === 'trialing' && subscription.trial_end 
        ? new Date(subscription.trial_end)
        : subscription.current_period_end 
          ? new Date(subscription.current_period_end)
          : null;
      
      if (endDate) {
        const today = new Date();
        const timeDiff = endDate.getTime() - today.getTime();
        daysLeft = Math.ceil(timeDiff / (1000 * 3600 * 24));
        daysLeft = Math.max(0, daysLeft); // Ensure non-negative
      }

      setSubscriptionInfo({
        status: subscription.status as 'active' | 'trialing',
        plan: subscription.plan,
        trial_end: subscription.trial_end,
        daysLeft,
        current_period_end: subscription.current_period_end,
        current_period_start: subscription.current_period_start,
        cancel_at_period_end: subscription.cancel_at_period_end ?? false,
        stripe_subscription_id: subscription.stripe_subscription_id
      });
    };

    fetchSubscriptionInfo();
  }, [user, profile]);

  const refetch = async () => {
    setLoading(true);
    if (!user || !profile) {
      setLoading(false);
      return;
    }

    try {
      const { data: subscriptions, error } = await supabase
        .from('subscriptions')
        .select('status, plan, trial_end, current_period_end, current_period_start, cancel_at_period_end, stripe_subscription_id')
        .eq('user_id', user.id)
        .in('status', ['active', 'trialing']);

      if (error) {
        console.error('Error fetching subscription info:', error);
        setLoading(false);
        return;
      }

      if (subscriptions && subscriptions.length > 0) {
        const subscription = subscriptions[0];
        let daysLeft: number | undefined;
        
        const endDate = subscription.status === 'trialing' && subscription.trial_end 
          ? new Date(subscription.trial_end)
          : subscription.current_period_end 
            ? new Date(subscription.current_period_end)
            : null;
        
        if (endDate) {
          const today = new Date();
          const timeDiff = endDate.getTime() - today.getTime();
          daysLeft = Math.ceil(timeDiff / (1000 * 3600 * 24));
          daysLeft = Math.max(0, daysLeft);
        }

        setSubscriptionInfo({
          status: subscription.status as 'active' | 'trialing',
          plan: subscription.plan,
          trial_end: subscription.trial_end,
          daysLeft,
          current_period_end: subscription.current_period_end,
          current_period_start: subscription.current_period_start,
          cancel_at_period_end: subscription.cancel_at_period_end ?? false,
          stripe_subscription_id: subscription.stripe_subscription_id
        });
      }
    } catch (error) {
      console.error('Error fetching subscription info:', error);
    } finally {
      setLoading(false);
    }
  };

  return { subscriptionInfo, loading, refetch };
};
