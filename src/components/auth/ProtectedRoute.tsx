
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
        console.log('ProtectedRoute: Session confirmed from context');
        setSessionConfirmed(true);
        setSessionChecked(true);
        return;
      }

      // Otherwise, check with Supabase directly (even while loading)
      console.log('ProtectedRoute: Checking session with Supabase');
      const { data } = await supabase.auth.getSession();
      if (cancelled) return;
      if (data.session) {
        console.log('ProtectedRoute: Session confirmed from Supabase:', data.session.user.id);
        setSessionConfirmed(true);
      } else {
        console.log('ProtectedRoute: No session found in Supabase');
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
          console.log('ProtectedRoute: Using cached subscription data');
          return data;
        }
      }
    } catch (error) {
      console.warn('ProtectedRoute: Failed to read subscription cache:', error);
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
      console.warn('ProtectedRoute: Failed to cache subscription data:', error);
    }
  };

  // Check subscription status with timeout and caching
  const checkSubscription = useCallback(async (userId: string, retryCount = 0) => {
    if (!userId) {
      console.warn('ProtectedRoute: No userId provided for subscription check');
      return { isActive: false, isTrialExpired: false };
    }

    // Try cache first
    const cached = getCachedSubscription(userId);
    if (cached && retryCount === 0) {
      console.log('ProtectedRoute: Using cached subscription:', cached);
      setSubscriptionInfo(cached);
      const isTrialExpired = cached.status === 'trialing' && cached.trial_end && new Date(cached.trial_end) < new Date();
      const isActive = (cached.status === 'active' || cached.status === 'trialing') && !isTrialExpired;
      return { isActive, isTrialExpired };
    }

    const MAX_RETRIES = 3;
    const RETRY_DELAY = 300;
    const TIMEOUT_MS = 7000; // 7 second timeout

    try {
      console.log('ProtectedRoute: Checking subscription for admin user:', userId, 'attempt:', retryCount + 1);
      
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
          console.log('ProtectedRoute: Retrying subscription check in', RETRY_DELAY, 'ms');
          await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
          return checkSubscription(userId, retryCount + 1);
        }
        
        return { isActive: false, isTrialExpired: false };
      }

      // If no data found, user has no subscription
      if (!data) {
        console.log('ProtectedRoute: No subscription found for user:', userId);
        
        // If this is the first attempt and we're within a few seconds of signup, retry
        if (retryCount === 0) {
          console.log('ProtectedRoute: Retrying subscription check in', RETRY_DELAY, 'ms (first attempt)');
          await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
          return checkSubscription(userId, retryCount + 1);
        }
        
        return { isActive: false, isTrialExpired: false };
      }

      console.log('ProtectedRoute: Found subscription data:', data);

      // Cache the result
      setCachedSubscription(userId, data);

      // Check if trial is expired
      const isTrialExpired = data.status === 'trialing' && data.trial_end && new Date(data.trial_end) < new Date();
      const isActive = (data.status === 'active' || data.status === 'trialing') && !isTrialExpired;
      
      console.log('ProtectedRoute: Subscription check result:', { 
        subscription: data, 
        isActive,
        isTrialExpired,
        currentDate: new Date().toISOString(),
        trialEnd: data.trial_end,
        userId 
      });
      
      // Always update subscription info
      setSubscriptionInfo({
        status: data.status,
        plan: data.plan,
        trial_end: data.trial_end
      });
      
      return { isActive, isTrialExpired };
    } catch (error) {
      console.error('ProtectedRoute: Subscription check error:', error);
      
      // If timeout or other error, use cached data if available
      if (error.message === 'Subscription check timeout' && cached) {
        console.log('ProtectedRoute: Timeout occurred, falling back to cached data');
        setSubscriptionInfo(cached);
        const isTrialExpired = cached.status === 'trialing' && cached.trial_end && new Date(cached.trial_end) < new Date();
        const isActive = (cached.status === 'active' || cached.status === 'trialing') && !isTrialExpired;
        return { isActive, isTrialExpired };
      }
      
      // If timeout and no cache, allow access optimistically
      if (error.message === 'Subscription check timeout') {
        console.log('ProtectedRoute: Timeout with no cache, allowing access optimistically');
        return { isActive: true, isTrialExpired: false };
      }
      
      // Retry on error if we haven't exceeded max retries
      if (retryCount < MAX_RETRIES) {
        console.log('ProtectedRoute: Retrying subscription check in', RETRY_DELAY, 'ms');
        await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
        return checkSubscription(userId, retryCount + 1);
      }
      
      // Final fallback - allow access rather than block
      console.log('ProtectedRoute: Max retries exceeded, allowing access optimistically');
      return { isActive: true, isTrialExpired: false };
    }
  }, []);

  useEffect(() => {
    const handleSubscriptionCheck = async () => {
      if (!user || !sessionConfirmed) return;

      const userRole = profile?.role || user?.user_metadata?.role;
      
      // Only check subscription for admin users
      if (userRole === 'admin') {
        console.log('ProtectedRoute: Starting subscription check for admin user');
        
        // Set a timeout to ensure we don't get stuck
        const timeoutId = setTimeout(() => {
          console.log('ProtectedRoute: Subscription check timeout, proceeding optimistically');
          setHasActiveSubscription(true);
          setIsTrialExpired(false);
          setSubscriptionChecked(true);
        }, 8000); // 8 second fallback timeout
        
        try {
          const { isActive, isTrialExpired } = await checkSubscription(user.id);
          console.log('ProtectedRoute: Subscription check completed:', { isActive, isTrialExpired });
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

  useEffect(() => {
    console.log('ProtectedRoute: User authenticated:', !!user, 'Session:', !!session, 'Loading:', loading);
    console.log('ProtectedRoute: User role from profile:', profile?.role);
    console.log('ProtectedRoute: User role from metadata:', user?.user_metadata?.role);
    console.log('ProtectedRoute: Current path:', location.pathname);
    console.log('ProtectedRoute: Subscription checked:', subscriptionChecked, 'Has subscription:', hasActiveSubscription);
  }, [user, session, loading, profile?.role, location.pathname, user?.user_metadata?.role, subscriptionChecked, hasActiveSubscription]);

  // Allow access to auth pages regardless of authentication state
  if (location.pathname === '/admin/auth' || location.pathname === '/parent/auth' || location.pathname === '/staff/auth' || location.pathname === '/auth') {
    console.log('ProtectedRoute: On auth page, allowing access regardless of auth state');
    return <Outlet />;
  }

  // Allow access to subscription page regardless of subscription status
  if (location.pathname === '/admin/subscribe' || location.pathname === '/admin/success' || location.pathname === '/admin/cancel' || location.pathname === '/trial-expired') {
    console.log('ProtectedRoute: On subscription-related page, allowing access');
    return <Outlet />;
  }

  // While checking authentication state or waiting for profile/gym, show loading spinner
  if (loading || !sessionChecked || (user && !profile) || (user && (!allowedRoles?.includes('parent')) && !profile?.gym_id)) {
    console.log('ProtectedRoute: Loading (auth/session/profile/gym), showing spinner...', { loading, sessionChecked, hasUser: !!user, hasProfile: !!profile, hasGymId: !!profile?.gym_id });
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  // If not authenticated (from context OR direct Supabase check), redirect to auth selection page
  if (!session && !user && !sessionConfirmed) {
    console.log('User not authenticated, redirecting to /auth from', location.pathname);
    return <Navigate to="/auth" replace state={{ from: location }} />;
  }

  // Determine the user role: prefer profile.role, fall back to user.user_metadata.role
  const userRole = profile?.role || user?.user_metadata?.role;
  console.log('ProtectedRoute: Determined user role:', userRole);

  // If role is still undefined, wait (show loading) to avoid incorrect redirects
  if (!userRole) {
    console.log('ProtectedRoute: User role not yet determined, waiting...');
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  // For admin users, check subscription status
  if (userRole === 'admin' && !subscriptionChecked) {
    console.log('ProtectedRoute: Admin subscription check in progress, showing spinner...');
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  // If admin user has expired trial, redirect to trial expired page
  if (userRole === 'admin' && subscriptionChecked && isTrialExpired) {
    console.log('ProtectedRoute: Admin user with expired trial, redirecting to /trial-expired');
    return <Navigate to="/trial-expired" replace />;
  }

  // If admin user doesn't have active or trialing subscription, redirect to subscribe page
  if (userRole === 'admin' && subscriptionChecked && !hasActiveSubscription && !isTrialExpired) {
    console.log('ProtectedRoute: Admin user without active/trialing subscription, redirecting to /admin/subscribe');
    return <Navigate to="/admin/subscribe" replace />;
  }

  // Check if user has the required role (if allowedRoles is specified)
  if (allowedRoles && allowedRoles.length > 0) {
    if (!allowedRoles.includes(userRole)) {
      console.log(`ProtectedRoute: User role ${userRole} not allowed, redirecting`);
      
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
    console.log('ProtectedRoute: Parent user detected, redirecting to parent portal');
    return <Navigate to="/parent-portal" replace />;
  }

  // If authenticated as admin or staff, but trying to access parent portal, redirect to dashboard
  if (userRole !== 'parent' && !allowedRoles && location.pathname.startsWith('/parent-portal')) {
    console.log('ProtectedRoute: Non-parent user trying to access parent portal, redirecting to dashboard');
    return <Navigate to="/dashboard" replace />;
  }

  // If authenticated, show the protected route with gym_id context
  const gymId = profile?.gym_id;
  
  if (!gymId) {
    console.log('ProtectedRoute: No gym_id found in profile, firstLoad:', firstLoad.current);
    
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

  console.log('ProtectedRoute: Providing gym_id to children:', gymId);
  return <Outlet context={{ gymId }} />;
};
