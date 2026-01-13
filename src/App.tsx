
// ZNE - 08/30/2025
import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Dashboard from '@/pages/Dashboard';
import Calendar from '@/pages/Calendar';
import Students from '@/pages/Students';
import ClassScheduling from '@/pages/ClassScheduling';
import Progress from '@/pages/Progress';
import Inventory from '@/pages/Inventory';
import Reports from '@/pages/Reports';
import ReportBuilder from '@/pages/ReportBuilder';
import StaffManagement from '@/pages/StaffManagement';
import Settings from '@/pages/Settings';
import Support from '@/pages/Support';
import StaffPortal from '@/pages/StaffPortal';
import ParentPortal from '@/pages/ParentPortal';
import PublicParentPortal from '@/pages/PublicParentPortal';
import ParentAccount from '@/pages/ParentAccount';
import ParentClassBrowser from '@/pages/ParentClassBrowser';
import NotFound from '@/pages/NotFound';
import ParentSignup from '@/pages/parent-signup';
import ParentSignupSuccess from '@/pages/ParentSignupSuccess';
import AdminLogin from '@/components/admin/AdminLogin';
import AdminSignup from '@/components/admin/AdminSignup';
import AdminSubscribe from '@/components/admin/AdminSubscribe';
import ConfirmCheckout from '@/components/admin/ConfirmCheckout';
import SubscriptionSuccess from '@/pages/admin/SubscriptionSuccess';
import SubscriptionCancel from '@/pages/admin/SubscriptionCancel';
import TrialExpired from '@/pages/TrialExpired';
import ParentAuth from '@/pages/ParentAuth';
import StaffAuth from '@/pages/StaffAuth';
import AuthSelection from '@/pages/auth';
import ResetPassword from '@/pages/ResetPassword';
import Index from '@/pages/Index';
import Features from '@/pages/Features';
import About from '@/pages/About';
import Contact from '@/pages/Contact';
import TermsOfService from '@/pages/TermsOfService';
import RequestDeletion from '@/pages/RequestDeletion';
import PrivacyPolicy from '@/pages/PrivacyPolicy';
import { AuthProvider } from '@/contexts/AuthContext';
import { CartProvider } from '@/contexts/CartContext';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { MessageProvider } from '@/contexts/MessageContext';
import { GymProvider } from '@/contexts/GymContext';
import ClassStudents from '@/components/classes/ClassStudents';
import StudentDetails from '@/components/students/StudentDetails';
import EventDetails from '@/pages/EventDetails';
import CheckoutPage from "./components/parent-portal/CheckoutPage";
import PaymentSuccess from "./pages/PaymentSuccess";
import ErrorBoundary from "@/components/ErrorBoundary";

function App() {
  // Check if we're on the portal subdomain
  const isPortalSubdomain = window.location.hostname.startsWith('portal.');
  
  return (
    <AuthProvider>
      <CartProvider>
        <MessageProvider>
          <GymProvider>
            <Routes>
            {!isPortalSubdomain && (
              <>
                {/* Public routes - main domain only */}
                <Route path="/" element={<Index />} />
                <Route path="/features" element={<Features />} />
                <Route path="/about" element={<About />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/terms-of-service" element={<TermsOfService />} />
                <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                <Route path="/request-deletion" element={<RequestDeletion />} />
                <Route path="/auth" element={<AuthSelection />} />
                <Route path="/parent-signup/:gymCode" element={<ParentSignup />} />
                <Route path="/parent-signup-success" element={<ParentSignupSuccess />} />
            
                {/* Authentication routes */}
                <Route path="/admin/login" element={<AdminLogin />} />
                <Route path="/admin/signup" element={<AdminSignup />} />
                <Route path="/admin/subscribe" element={<AdminSubscribe />} />
                <Route path="/admin/confirm" element={<ConfirmCheckout />} />
                <Route path="/admin/success" element={<SubscriptionSuccess />} />
                <Route path="/admin/cancel" element={<SubscriptionCancel />} />
                <Route path="/trial-expired" element={<TrialExpired />} />
                <Route path="/payment-success" element={<PaymentSuccess />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/parent/auth" element={<ParentAuth />} />
                <Route path="/staff/auth" element={<StaffAuth />} />
                
                {/* Redirect old admin auth routes */}
                <Route path="/admin/auth" element={<Navigate to="/admin/login" replace />} />
                <Route path="/login" element={<Navigate to="/auth" replace />} />

                {/* Admin-only routes */}
                <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/calendar" element={<Calendar />} />
                  <Route path="/students" element={<Students />} />
                  <Route path="/students/:studentId" element={<StudentDetails />} />
                  <Route path="/classes" element={<ClassScheduling />} />
                  <Route path="/classes/:classId/students" element={<ClassStudents />} />
                  <Route path="/events/:eventId" element={<EventDetails />} />
                  <Route path="/progress" element={<Progress />} />
                  <Route path="/inventory" element={<Inventory />} />
                  <Route path="/reports" element={<Reports />} />
                  <Route path="/report-builder" element={<ReportBuilder />} />
                  <Route path="/staff" element={<StaffManagement />} />
                  <Route path="/settings/*" element={<Settings />} />
                  <Route path="/support" element={<Support />} />
                </Route>
                
                {/* Staff portal - accessible by both admin and staff */}
                <Route element={<ProtectedRoute allowedRoles={['admin', 'staff']} />}>
                  <Route path="/staff-portal" element={<StaffPortal />} />
                </Route>
                
                {/* Public parent portal landing page - gym-specific URLs */}
                <Route path="/:gymSlug/parent-portal" element={
                  <ErrorBoundary>
                    <PublicParentPortal />
                  </ErrorBoundary>
                } />
                <Route path="/:gymSlug/parent/auth" element={<ParentAuth />} />
            
                {/* Protected parent portal routes - gym-specific URLs */}
                <Route element={<ProtectedRoute allowedRoles={['parent', 'admin']} />}>
                  <Route path="/:gymSlug/parent-portal/dashboard" element={
                    <ErrorBoundary>
                      <ParentPortal />
                    </ErrorBoundary>
                  } />
                  <Route path="/:gymSlug/parent-portal/account" element={
                    <ErrorBoundary>
                      <ParentAccount />
                    </ErrorBoundary>
                  } />
                  <Route path="/:gymSlug/parent-portal/classes" element={
                    <ErrorBoundary>
                      <ParentClassBrowser />
                    </ErrorBoundary>
                  } />
                  <Route path="/:gymSlug/checkout" element={
                    <ErrorBoundary>
                      <CheckoutPage />
                    </ErrorBoundary>
                  } />
                </Route>
                
                {/* Legacy parent portal routes - redirect to gym-specific URLs */}
                <Route element={<ProtectedRoute allowedRoles={['parent', 'admin']} />}>
                  <Route path="/parent-portal" element={
                    <ErrorBoundary>
                      <ParentPortal />
                    </ErrorBoundary>
                  } />
                  <Route path="/parent-portal/account" element={
                    <ErrorBoundary>
                      <ParentAccount />
                    </ErrorBoundary>
                  } />
                  <Route path="/parent-portal/classes" element={
                    <ErrorBoundary>
                      <ParentClassBrowser />
                    </ErrorBoundary>
                  } />
                  <Route path="/checkout" element={
                    <ErrorBoundary>
                      <CheckoutPage />
                    </ErrorBoundary>
                  } />
                </Route>
              </>
            )}
            
            {isPortalSubdomain && (
              <>
                {/* Portal subdomain routes - portal.sparkmotion.io/{gymSlug} - NO AUTH REQUIRED */}
                
                {/* Public parent portal dashboard - no auth needed */}
                <Route path="/:gymSlug" element={
                  <ErrorBoundary>
                    <ParentPortal />
                  </ErrorBoundary>
                } />
                <Route path="/:gymSlug/auth" element={<ParentAuth />} />
                <Route path="/:gymSlug/login" element={
                  <ErrorBoundary>
                    <PublicParentPortal />
                  </ErrorBoundary>
                } />
                
                {/* Other parent portal routes - no auth required on subdomain */}
                <Route path="/:gymSlug/account" element={
                  <ErrorBoundary>
                    <ParentAccount />
                  </ErrorBoundary>
                } />
                <Route path="/:gymSlug/classes" element={
                  <ErrorBoundary>
                    <ParentClassBrowser />
                  </ErrorBoundary>
                } />
                <Route path="/:gymSlug/checkout" element={
                  <ErrorBoundary>
                    <CheckoutPage />
                  </ErrorBoundary>
                } />
              </>
            )}

            {/* 404 page */}
            <Route path="*" element={<NotFound />} />
            </Routes>
          </GymProvider>
        </MessageProvider>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
