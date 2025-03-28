
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export const ProtectedRoute = () => {
  const { user, session, loading } = useAuth();
  const location = useLocation();
  const [checkingSession, setCheckingSession] = useState(true);
  const [hasSession, setHasSession] = useState(false);

  // Double-check session directly with Supabase
  useEffect(() => {
    const verifySession = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        console.log('ProtectedRoute: Direct session check:', !!data.session);
        setHasSession(!!data.session);
      } catch (error) {
        console.error('Error checking session:', error);
        setHasSession(false);
      } finally {
        setCheckingSession(false);
      }
    };

    // Set a timeout to prevent getting stuck in loading state
    const sessionTimeout = setTimeout(() => {
      console.log('ProtectedRoute: Session check timed out');
      setCheckingSession(false);
      setHasSession(false); // Assume no session if the check times out
    }, 10000); // Increased to 10 seconds from the previous 5 seconds
    
    verifySession();
    
    return () => clearTimeout(sessionTimeout);
  }, [location.pathname]);

  useEffect(() => {
    console.log('ProtectedRoute: User authenticated:', !!user, 'Session:', !!session, 'Loading:', loading, 'Has direct session:', hasSession, 'Checking session:', checkingSession);
  }, [user, session, loading, hasSession, checkingSession]);

  // While checking authentication state, show loading spinner
  // Added a short-circuit: if loading takes too long but we know user isn't authenticated, redirect
  if ((loading || checkingSession) && !(((!user && !session) || !hasSession) && !loading)) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  // If not authenticated by ANY check, redirect to admin login page
  // Use session as the primary check, with user and hasSession as fallbacks
  if ((!session && !hasSession) || (!user && !hasSession)) {
    console.log('User not authenticated, redirecting to /admin/auth from', location.pathname);
    return <Navigate to="/admin/auth" replace state={{ from: location }} />;
  }

  // If authenticated, show the protected route
  return <Outlet />;
};
