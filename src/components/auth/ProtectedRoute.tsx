
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';

interface ProtectedRouteProps {
  allowedRoles?: string[];
}

export const ProtectedRoute = ({ allowedRoles }: ProtectedRouteProps = {}) => {
  const { user, session, profile, loading } = useAuth();
  const location = useLocation();

  useEffect(() => {
    console.log('ProtectedRoute: User authenticated:', !!user, 'Session:', !!session, 'Loading:', loading);
    console.log('ProtectedRoute: User role from profile:', profile?.role);
    console.log('ProtectedRoute: User role from metadata:', user?.user_metadata?.role);
    console.log('ProtectedRoute: Current path:', location.pathname);
  }, [user, session, loading, profile?.role, location.pathname, user?.user_metadata?.role]);

  // Allow access to auth pages regardless of authentication state
  if (location.pathname === '/admin/auth' || location.pathname === '/parent/auth' || location.pathname === '/staff/auth' || location.pathname === '/auth') {
    console.log('ProtectedRoute: On auth page, allowing access regardless of auth state');
    return <Outlet />;
  }

  // While checking authentication state, show loading spinner
  if (loading) {
    console.log('ProtectedRoute: Authentication state is loading, showing spinner...');
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  // If not authenticated, redirect to auth selection page
  if (!session || !user) {
    console.log('User not authenticated, redirecting to /auth from', location.pathname);
    return <Navigate to="/auth" replace state={{ from: location }} />;
  }

  // Determine the user role: prefer profile.role, fall back to user.user_metadata.role
  const userRole = profile?.role || user.user_metadata?.role;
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
