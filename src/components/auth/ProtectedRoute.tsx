
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface ProtectedRouteProps {
  allowedRoles?: string[];
}

export const ProtectedRoute = ({ allowedRoles }: ProtectedRouteProps = {}) => {
  const { user, session, profile, loading } = useAuth();
  const location = useLocation();
  const { toast } = useToast();
  const [sessionChecked, setSessionChecked] = useState(false);
  const [sessionConfirmed, setSessionConfirmed] = useState(false);
  const [subscriptionChecked, setSubscriptionChecked] = useState(false);
  const [hasActiveSubscription, setHasActiveSubscription] = useState(false);
  const [subscriptionInfo, setSubscriptionInfo] = useState<{
    status: string;
    plan: string;
    trial_end?: string;
  } | null>(null);

  // Use useEffect to double-check the session with Supabase directly
  useEffect(() => {
    const confirmSession = async () => {
      if (!loading) {
        // If we already have a session in context, we're good
        if (session && user) {
          console.log('ProtectedRoute: Session confirmed from context');
          setSessionConfirmed(true);
          setSessionChecked(true);
          return;
        }

        // Otherwise, check with Supabase directly
        console.log('ProtectedRoute: Checking session with Supabase');
        const { data } = await supabase.auth.getSession();
        if (data.session) {
          console.log('ProtectedRoute: Session confirmed from Supabase:', data.session.user.id);
          setSessionConfirmed(true);
        } else {
          console.log('ProtectedRoute: No session found in Supabase');
        }
        setSessionChecked(true);
      }
    };

    confirmSession();
  }, [loading, session, user]);

  // Check subscription status for admin users
  useEffect(() => {
    const checkSubscription = async () => {
      if (!user || !sessionConfirmed) return;

      const userRole = profile?.role || user?.user_metadata?.role;
      
      // Only check subscription for admin users
      if (userRole === 'admin') {
        try {
          console.log('ProtectedRoute: Checking subscription for admin user:', user.id);
          // Simplified query to avoid RLS recursion issues - no filtering by status
          const { data: subscriptions, error } = await supabase
            .from('subscriptions')
            .select('status, plan, trial_end')
            .eq('user_id', user.id);

          if (error) {
            console.error('ProtectedRoute: Subscription check error:', error);
            
            // Check for specific RLS recursion or permission errors
            if (error.message?.includes('infinite recursion') || 
                error.message?.includes('permission denied') ||
                error.code === 'PGRST116' ||
                error.code === '42501') {
              toast({
                title: 'Subscription Check Failed',
                description: 'Subscription check failed due to permission issue. Please contact support.',
                variant: 'destructive',
              });
              console.error('ProtectedRoute: RLS recursion or permission error detected:', error);
            } else {
              toast({
                title: 'Error',
                description: 'Failed to check subscription status. Please try again.',
                variant: 'destructive',
              });
            }
            setHasActiveSubscription(false); // Default to no subscription on error
            setSubscriptionInfo(null);
          } else {
            // Check if user has any active or trialing subscription
            const hasValidSubscription = subscriptions && subscriptions.some(sub => 
              sub.status === 'active' || sub.status === 'trialing'
            );
            
            console.log('ProtectedRoute: Subscription check result:', { 
              subscriptions, 
              hasValidSubscription,
              userId: user.id 
            });
            
            setHasActiveSubscription(hasValidSubscription);
            
            // Store subscription info for display
            if (hasValidSubscription && subscriptions.length > 0) {
              const activeSub = subscriptions.find(sub => 
                sub.status === 'active' || sub.status === 'trialing'
              );
              setSubscriptionInfo({
                status: activeSub!.status,
                plan: activeSub!.plan,
                trial_end: activeSub!.trial_end
              });
            } else {
              setSubscriptionInfo(null);
            }
            
            if (!hasValidSubscription) {
              console.log('ProtectedRoute: No active or trialing subscription found for admin user');
            }
          }
        } catch (error: any) {
          console.error('ProtectedRoute: Error checking subscription:', error);
          
          // Check for specific RLS recursion or permission errors in caught exceptions
          if (error?.message?.includes('infinite recursion') || 
              error?.message?.includes('permission denied') ||
              error?.code === 'PGRST116' ||
              error?.code === '42501') {
            toast({
              title: 'Subscription Check Failed',
              description: 'Subscription check failed due to permission issue. Please contact support.',
              variant: 'destructive',
            });
            console.error('ProtectedRoute: RLS recursion or permission error in catch block:', error);
          } else {
            toast({
              title: 'Error',
              description: 'Failed to check subscription status. Please try again.',
              variant: 'destructive',
            });
          }
          setHasActiveSubscription(false);
          setSubscriptionInfo(null);
        }
      } else {
        // Non-admin users don't need subscription check
        setHasActiveSubscription(true);
        setSubscriptionInfo(null);
      }
      
      setSubscriptionChecked(true);
    };

    checkSubscription();
  }, [user, sessionConfirmed, profile?.role]);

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
  if (location.pathname === '/admin/subscribe' || location.pathname === '/admin/success' || location.pathname === '/admin/cancel') {
    console.log('ProtectedRoute: On subscription-related page, allowing access');
    return <Outlet />;
  }

  // While checking authentication state, show loading spinner
  if (loading || !sessionChecked) {
    console.log('ProtectedRoute: Authentication state is loading, showing spinner...');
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

  // If admin user doesn't have active or trialing subscription, redirect to subscribe page
  if (userRole === 'admin' && subscriptionChecked && !hasActiveSubscription) {
    console.log('ProtectedRoute: Admin user without active/trialing subscription, redirecting to /admin/subscribe');
    return <Navigate to="/admin/subscribe" replace />;
  }

  // Check if user has the required role (if allowedRoles is specified)
  if (allowedRoles && allowedRoles.length > 0) {
    if (!allowedRoles.includes(userRole)) {
      console.log(`ProtectedRoute: User role ${userRole} not allowed, redirecting to dashboard`);
      return <Navigate to="/dashboard" replace />;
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

  // If authenticated, show the protected route
  return <Outlet />;
};
