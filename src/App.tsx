
import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { LayoutProvider } from '@/contexts/LayoutContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { MessageProvider } from '@/contexts/MessageContext';
import { CartProvider } from '@/contexts/CartContext';
import ErrorBoundary from '@/components/ErrorBoundary';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';

// Lazy loading pages for better performance
const Index = lazy(() => import('@/pages/Index'));
const ParentPortal = lazy(() => import('@/pages/ParentPortal'));
const ParentAuth = lazy(() => import('@/pages/ParentAuth'));
const AdminDashboard = lazy(() => import('@/components/admin/AdminDashboard'));
const StripeCallbackPage = lazy(() => import('@/pages/StripeCallbackPage'));
const SuccessPage = lazy(() => import('@/pages/SuccessPage'));
const CancelPage = lazy(() => import('@/pages/CancelPage'));
const CheckoutPage = lazy(() => import('@/components/parent-portal/CheckoutPage'));

// Create a single QueryClient instance
const queryClient = new QueryClient();

const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <BrowserRouter>
          <AuthProvider>
            <LayoutProvider>
              <MessageProvider>
                <CartProvider>
                  <ErrorBoundary>
                    <Suspense fallback={<div className="flex h-screen w-full items-center justify-center">Loading...</div>}>
                      <Routes>
                        {/* Public routes */}
                        <Route path="/" element={<Index />} />
                        <Route path="/parent/auth" element={<ParentAuth />} />
                        <Route path="/auth" element={<ParentAuth />} />
                        <Route path="/success" element={<SuccessPage />} />
                        <Route path="/cancel" element={<CancelPage />} />
                        
                        {/* Protected parent routes */}
                        <Route
                          path="/parent-portal/*"
                          element={
                            <ProtectedRoute allowedRoles={['parent']}>
                              <ParentPortal />
                            </ProtectedRoute>
                          }
                        />
                        <Route path="/checkout" element={<CheckoutPage />} />
                        
                        {/* Protected admin routes */}
                        <Route
                          path="/admin"
                          element={
                            <ProtectedRoute allowedRoles={['admin']}>
                              <AdminDashboard />
                            </ProtectedRoute>
                          }
                        />
                        <Route path="/admin/stripe-callback" element={<StripeCallbackPage />} />
                      </Routes>
                    </Suspense>
                  </ErrorBoundary>
                </CartProvider>
              </MessageProvider>
            </LayoutProvider>
          </AuthProvider>
        </BrowserRouter>
      </ThemeProvider>
    </QueryClientProvider>
  );
};

export default App;
