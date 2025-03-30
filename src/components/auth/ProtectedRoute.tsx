
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';

export const ProtectedRoute = () => {
  const { user, session, profile, loading } = useAuth();
  const location = useLocation();

  useEffect(() => {
    console.log('ProtectedRoute: User authenticated:', !!user, 'Session:', !!session, 'Loading:', loading);
    console.log('ProtectedRoute: User role:', profile?.role);
    console.log('ProtectedRoute: Current path:', location.pathname);
  }, [user, session, loading, profile?.role, location.pathname]);

  // Always allow access to login page, even when authenticated
  if (location.pathname === '/login') {
    console.log('ProtectedRoute: On /login page, allowing access regardless of auth state');
    return <Outlet />;
  }

  // While checking authentication state, show loading spinner
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  // If not authenticated, redirect to login page
  if (!session || !user) {
    console.log('User not authenticated, redirecting to /login from', location.pathname);
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // If authenticated as parent, redirect to parent portal
  if (profile?.role === 'parent' && !location.pathname.startsWith('/parent-portal')) {
    console.log('Parent user detected, redirecting to parent portal');
    return <Navigate to="/parent-portal" replace />;
  }

  // If authenticated as admin or staff, but trying to access parent portal, redirect to dashboard
  if (profile?.role !== 'parent' && location.pathname.startsWith('/parent-portal')) {
    console.log('Non-parent user trying to access parent portal, redirecting to dashboard');
    return <Navigate to="/dashboard" replace />;
  }

  // If authenticated, show the protected route
  return <Outlet />;
};
