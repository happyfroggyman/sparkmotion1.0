
import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

export const ProtectedRoute = () => {
  const { user, profile, loading, portalType } = useAuth();
  const location = useLocation();

  // Redirect staff users to staff portal if they try to access admin routes
  useEffect(() => {
    if (profile && portalType === 'staff' && location.pathname === '/dashboard') {
      // Redirect staff to staff portal
      window.location.href = '/staff-portal';
    }
  }, [profile, portalType, location]);

  // While checking authentication state, show nothing
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  // If not authenticated, redirect to login page
  if (!user) {
    return <Navigate to="/" replace />;
  }

  // If authenticated, show the protected route
  return <Outlet />;
};
