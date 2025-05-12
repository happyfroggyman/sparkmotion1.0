
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ParentDashboard } from "@/components/parent-portal/ParentDashboard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { EnrollmentManager } from "@/components/parent-portal/EnrollmentManager";
import { PaymentManager } from "@/components/parent-portal/PaymentManager";
import { SkillProgress } from "@/components/parent-portal/SkillProgress";
import { ProfileManager } from "@/components/parent-portal/ProfileManager";
import { CheckoutPage } from "@/components/parent-portal/CheckoutPage";
import { useState } from "react";
import { Helmet } from "react-helmet";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export default function ParentPortal() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [showCheckout, setShowCheckout] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  // Check if returning from checkout with success message
  const checkoutSuccess = location.state?.checkoutSuccess;

  if (checkoutSuccess) {
    // Clear the state to prevent showing the message again on refresh
    window.history.replaceState({}, document.title);
    
    // Show success toast
    toast({
      title: "Enrollment Successful",
      description: "Thank you for your enrollment!",
    });
  }

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      toast({
        title: "Logged out",
        description: "You have been successfully logged out",
      });
      navigate("/login");
    } catch (error) {
      console.error("Error logging out:", error);
      toast({
        title: "Error",
        description: "Failed to log out. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleShowCheckout = (cartItems) => {
    // Navigate to checkout page with cart items
    navigate('/checkout', { state: { cartItems } });
  };

  return (
    <DashboardLayout>
      <Helmet>
        <title>Parent Portal | SparkMotion</title>
      </Helmet>
      
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Parent Portal</h1>
            <p className="text-muted-foreground mt-2">
              Manage enrollments, track progress, and handle payments for your children.
            </p>
          </div>
          <Button variant="outline" onClick={handleLogout} className="flex items-center gap-2">
            <LogOut size={16} />
            <span>Logout</span>
          </Button>
        </div>

        <Tabs defaultValue="dashboard" value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid grid-cols-5 md:w-fit w-full">
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="enrollment">Enrollment</TabsTrigger>
            <TabsTrigger value="payments">Payments</TabsTrigger>
            <TabsTrigger value="progress">Progress</TabsTrigger>
            <TabsTrigger value="profile">Profile</TabsTrigger>
          </TabsList>
          
          <Card className="mt-6">
            <TabsContent value="dashboard" className="p-4 md:p-6">
              <ParentDashboard />
            </TabsContent>
            
            <TabsContent value="enrollment" className="p-4 md:p-6">
              <EnrollmentManager onCheckout={handleShowCheckout} />
            </TabsContent>
            
            <TabsContent value="payments" className="p-4 md:p-6">
              <PaymentManager />
            </TabsContent>
            
            <TabsContent value="progress" className="p-4 md:p-6">
              <SkillProgress />
            </TabsContent>
            
            <TabsContent value="profile" className="p-4 md:p-6">
              <ProfileManager />
            </TabsContent>
          </Card>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
