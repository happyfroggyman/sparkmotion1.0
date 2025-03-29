
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { MessageProvider } from "@/contexts/MessageContext";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import Index from "./pages/Index";
import AdminAuth from "./pages/admin/auth";
import Dashboard from "./pages/Dashboard";
import Calendar from "./pages/Calendar";
import Students from "./pages/Students";
import Progress from "./pages/Progress";
import Inventory from "./pages/Inventory";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";
import StaffManagement from "./pages/StaffManagement";
import ClassScheduling from "./pages/ClassScheduling";
import StaffPortal from "./pages/StaffPortal";
import ParentPortal from "./pages/ParentPortal";
import NotFound from "./pages/NotFound";
import Support from "./pages/Support";
import StaffAuth from "./pages/staff/auth";
import ParentAuth from "./pages/parent/auth";
import ParentSignup from "./pages/parent-signup";
import ParentSignupSuccess from "./pages/parent-signup/success";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <MessageProvider>
          <Toaster />
          <Sonner />
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<Index />} />
            <Route path="/admin/auth" element={<AdminAuth />} />
            <Route path="/staff/auth" element={<StaffAuth />} />
            <Route path="/parent/auth" element={<ParentAuth />} />
            <Route path="/staff-portal" element={<StaffPortal />} />
            <Route path="/parent-signup/:gymCode" element={<ParentSignup />} />
            <Route path="/parent-signup-success" element={<ParentSignupSuccess />} />
            
            {/* Protected routes */}
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/calendar" element={<Calendar />} />
              <Route path="/students" element={<Students />} />
              <Route path="/progress" element={<Progress />} />
              <Route path="/inventory" element={<Inventory />} />
              <Route path="/staff" element={<StaffManagement />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/support" element={<Support />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/parent-portal" element={<ParentPortal />} />
              <Route path="/class-scheduling" element={<ClassScheduling />} />
            </Route>
            
            {/* Catch-all route */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </MessageProvider>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
