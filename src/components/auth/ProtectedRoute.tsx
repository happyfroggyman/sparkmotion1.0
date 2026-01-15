
// ZNE - 08/30/2025
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useEffect, useState, useCallback, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabaseClient';
import { useToast } from '@/hooks/use-toast';

interface ProtectedRouteProps {
  allowedRoles?: string[];
}

export const ProtectedRoute = ({ allowedRoles }: ProtectedRouteProps = {}) => {
  const { user, session, profile, loading } = useAuth();
  const location = useLocation();
  const { toast } = useToast();
  const firstLoad = useRef(true); // Track first load to suppress initial error
  const [sessionChecked, setSessionChecked] = useState(false);
  const [sessionConfirmed, setSessionConfirmed] = useState(false);
  const [subscriptionChecked, setSubscriptionChecked] = useState(false);
  const [hasActiveSubscription, setHasActiveSubscription] = useState(false);
  const [isTrialExpired, setIsTrialExpired] = useState(false);
  const [subscriptionInfo, setSubscriptionInfo] = useState<{
    status: string;
    plan: string;
    trial_end?: string;
  } | null>(null);

  // Confirm session independently of loading to avoid race conditions on refresh
  useEffect(() => {
    let cancelled = false;
    const confirmSession = async () => {
      // If we already have a session in context, we're good
      if (session && user) {
        setSessionConfirmed(true);
        setSessionChecked(true);
        return;
      }

      // Otherwise, check with Supabase directly (even while loading)
      const { data } = await supabase.auth.getSession();
      if (cancelled) return;
      if (data.session) {
        setSessionConfirmed(true);
      }
      setSessionChecked(true);
    };

    confirmSession();
    return () => { cancelled = true; };
  }, [session, user]);

  // Cache management for subscription status
  const getCacheKey = (userId: string) => `subscription_cache_${userId}`;
  const CACHE_DURATION = 300000; // 5 minutes

  const getCachedSubscription = (userId: string) => {
    try {
      const cached = localStorage.getItem(getCacheKey(userId));
      if (cached) {
        const { data, timestamp } = JSON.parse(cached);
        if (Date.now() - timestamp < CACHE_DURATION) {
          return data;
        }
      }
    } catch (error) {
      // Silently fail on cache read errors
    }
    return null;
  };

  const setCachedSubscription = (userId: string, data: any) => {
    try {
      localStorage.setItem(getCacheKey(userId), JSON.stringify({
        data,
        timestamp: Date.now()
      }));
    } catch (error) {
      // Silently fail on cache write errors
    }
  };

  // Check subscription status with timeout and caching
  const checkSubscription = useCallback(async (userId: string, retryCount = 0) => {
    if (!userId) {
      return { isActive: false, isTrialExpired: false };
    }

    // Try cache first
    const cached = getCachedSubscription(userId);
    if (cached && retryCount === 0) {
      setSubscriptionInfo(cached);
      const isTrialExpired = cached.status === 'trialing' && cached.trial_end && new Date(cached.trial_end) < new Date();
      const isActive = (cached.status === 'active' || cached.status === 'trialing') && !isTrialExpired;
      return { isActive, isTrialExpired };
    }

    const MAX_RETRIES = 3;
    const RETRY_DELAY = 300;
    const TIMEOUT_MS = 7000; // 7 second timeout

    try {
      // Create timeout promise
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Subscription check timeout')), TIMEOUT_MS);
      });

      // Create subscription query promise
      const queryPromise = supabase
        .from('subscriptions')
        .select('status, plan, trial_end')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      // Race between query and timeout
      const { data, error } = await Promise.race([queryPromise, timeoutPromise]) as any;

      if (error) {
        console.error('ProtectedRoute: Subscription query error:', error);
        
        // Retry on error if we haven't exceeded max retries
        if (retryCount < MAX_RETRIES) {
          await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
          return checkSubscription(userId, retryCount + 1);
        }
        
        return { isActive: false, isTrialExpired: false };
      }

      // If no data found, user has no subscription
      if (!data) {
        // If this is the first attempt, retry
        if (retryCount === 0) {
          await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
          return checkSubscription(userId, retryCount + 1);
        }
        
        return { isActive: false, isTrialExpired: false };
      }

      // Cache the result
      setCachedSubscription(userId, data);

      // Check if trial is expired
      const isTrialExpired = data.status === 'trialing' && data.trial_end && new Date(data.trial_end) < new Date();
      // Allow past_due status temporarily - Stripe will retry payment (typically 3-5 retries over ~2 weeks)
      const isActive = (data.status === 'active' || data.status === 'trialing' || data.status === 'past_due') && !isTrialExpired;
      
      // Always update subscription info
      setSubscriptionInfo({
        status: data.status,
        plan: data.plan,
        trial_end: data.trial_end
      });
      
      return { isActive, isTrialExpired };
    } catch (error: any) {
      console.error('ProtectedRoute: Subscription check error:', error);
      
      // If timeout or other error, use cached data if available
      if (error.message === 'Subscription check timeout' && cached) {
        setSubscriptionInfo(cached);
        const isTrialExpired = cached.status === 'trialing' && cached.trial_end && new Date(cached.trial_end) < new Date();
        const isActive = (cached.status === 'active' || cached.status === 'trialing') && !isTrialExpired;
        return { isActive, isTrialExpired };
      }
      
      // If timeout and no cache, allow access optimistically
      if (error.message === 'Subscription check timeout') {
        return { isActive: true, isTrialExpired: false };
      }
      
      // Retry on error if we haven't exceeded max retries
      if (retryCount < MAX_RETRIES) {
        await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
        return checkSubscription(userId, retryCount + 1);
      }
      
      // Final fallback - allow access rather than block
      return { isActive: true, isTrialExpired: false };
    }
  }, []);

  useEffect(() => {
    const handleSubscriptionCheck = async () => {
      if (!user || !sessionConfirmed) return;

      const userRole = profile?.role || user?.user_metadata?.role;
      
      // Only check subscription for admin users
      if (userRole === 'admin') {
        // Set a timeout to ensure we don't get stuck
        const timeoutId = setTimeout(() => {
          setHasActiveSubscription(true);
          setIsTrialExpired(false);
          setSubscriptionChecked(true);
        }, 8000); // 8 second fallback timeout
        
        try {
          const { isActive, isTrialExpired } = await checkSubscription(user.id);
          setHasActiveSubscription(isActive);
          setIsTrialExpired(isTrialExpired);
        } catch (error) {
          console.error('ProtectedRoute: Subscription check failed:', error);
          // On error, assume no subscription but don't block
          setHasActiveSubscription(false);
          setIsTrialExpired(false);
        } finally {
          clearTimeout(timeoutId);
          setSubscriptionChecked(true);
        }
      } else {
        // Non-admin users don't need subscription check
        setHasActiveSubscription(true);
        setIsTrialExpired(false);
        setSubscriptionInfo(null);
        setSubscriptionChecked(true);
      }
    };

    handleSubscriptionCheck();
  }, [user, sessionConfirmed, profile?.role, checkSubscription]);

  // Add subscription info to context if needed
  useEffect(() => {
    if (subscriptionInfo && window) {
      (window as any).subscriptionInfo = subscriptionInfo;
    }
  }, [subscriptionInfo]);

  // Allow access to auth pages regardless of authentication state
  if (location.pathname === '/admin/auth' || location.pathname === '/parent/auth' || location.pathname === '/staff/auth' || location.pathname === '/auth') {
    return <Outlet />;
  }

  // Allow access to subscription page regardless of subscription status
  if (location.pathname === '/admin/subscribe' || location.pathname === '/admin/success' || location.pathname === '/admin/cancel' || location.pathname === '/trial-expired') {
    return <Outlet />;
  }

  // While checking authentication state or waiting for profile/gym, show loading spinner
  if (loading || !sessionChecked || (user && !profile) || (user && (!allowedRoles?.includes('parent')) && !profile?.gym_id)) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  // If not authenticated (from context OR direct Supabase check), redirect to auth selection page
  if (!session && !user && !sessionConfirmed) {
    return <Navigate to="/auth" replace state={{ from: location }} />;
  }

  // Determine the user role: prefer profile.role, fall back to user.user_metadata.role
  const userRole = profile?.role || user?.user_metadata?.role;

  // If role is still undefined, wait (show loading) to avoid incorrect redirects
  if (!userRole) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  // For admin users, check subscription status
  if (userRole === 'admin' && !subscriptionChecked) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  // If admin user has expired trial, redirect to trial expired page
  if (userRole === 'admin' && subscriptionChecked && isTrialExpired) {
    return <Navigate to="/trial-expired" replace />;
  }

  // If admin user doesn't have active or trialing subscription, redirect to subscribe page
  if (userRole === 'admin' && subscriptionChecked && !hasActiveSubscription && !isTrialExpired) {
    return <Navigate to="/admin/subscribe" replace />;
  }

  // Check if user has the required role (if allowedRoles is specified)
  if (allowedRoles && allowedRoles.length > 0) {
    if (!allowedRoles.includes(userRole)) {
      // Redirect based on user role
      if (userRole === 'staff') {
        return <Navigate to="/staff-portal" replace />;
      } else if (userRole === 'parent') {
        return <Navigate to="/parent-portal" replace />;
      } else {
        return <Navigate to="/auth" replace />;
      }
    }
  }

  // If authenticated as parent, redirect to parent portal
  if (userRole === 'parent' && !location.pathname.startsWith('/parent-portal') && !location.pathname.startsWith('/checkout')) {
    return <Navigate to="/parent-portal" replace />;
  }

  // If authenticated as admin or staff, but trying to access parent portal, redirect to dashboard
  if (userRole !== 'parent' && !allowedRoles && location.pathname.startsWith('/parent-portal')) {
    return <Navigate to="/dashboard" replace />;
  }

  // If authenticated, show the protected route with gym_id context
  const gymId = profile?.gym_id;
  
  if (!gymId) {
    // Only show error if not on first load
    if (!firstLoad.current) {
      toast({
        title: "Error",
        description: "No gym ID found. Please refresh the page.",
        variant: "destructive",
      });
    }
    
    // Set firstLoad to false after first check
    if (firstLoad.current) {
      firstLoad.current = false;
    }
    
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <p className="text-lg font-semibold">Dashboard unavailable</p>
          <p className="text-muted-foreground">
            {firstLoad.current ? "Loading..." : "No gym ID found. Please refresh the page."}
          </p>
        </div>
      </div>
    );
  }

  // Set firstLoad to false once we have gymId
  if (firstLoad.current) {
    firstLoad.current = false;
  }

  return <Outlet context={{ gymId }} />;
};
