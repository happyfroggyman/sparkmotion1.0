
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useEffect } from 'react';

export const ProtectedRoute = () => {
  const { user, session, loading } = useAuth();
  const location = useLocation();

  useEffect(() => {
    console.log('ProtectedRoute: User authenticated:', !!user, 'Session:', !!session, 'Loading:', loading);
  }, [user, session, loading]);

  // While checking authentication state, show loading spinner
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  // If not authenticated, redirect to admin login page
  if (!session || !user) {
    console.log('User not authenticated, redirecting to /admin/auth from', location.pathname);
    return <Navigate to="/admin/auth" replace state={{ from: location }} />;
  }

  // If authenticated, show the protected route
  return <Outlet />;
};
