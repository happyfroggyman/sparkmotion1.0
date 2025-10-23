import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { FamilyHub } from "@/components/parent-portal/FamilyHub";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { CartProvider } from "@/contexts/CartContext";
import { PaymentManager } from "@/components/parent-portal/PaymentManager";
import { SkillProgress } from "@/components/parent-portal/SkillProgress";
import { ClassesTab } from "@/components/parent-portal/ClassesTab";
import { StudentsTab } from "@/components/parent-portal/StudentsTab";
import { EnrollmentsTab } from "@/components/parent-portal/EnrollmentsTab";
import { RatingForm } from "@/components/parent-portal/RatingForm";
import { useState, useEffect } from "react";
import { Helmet } from "react-helmet";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { LogOut, ArrowLeft } from "lucide-react";
import { useNavigate, useLocation, useParams } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { useIsMobile } from "@/hooks/use-mobile";
import { useGymBranding } from "@/hooks/useGymBranding";

export default function ParentAccount() {
  const [activeTab, setActiveTab] = useState("family");
  const { profile, signOut, gymData } = useAuth();
  const { gymSlug } = useParams<{ gymSlug: string }>();
  
  // Apply custom branding for this gym
  useGymBranding(gymSlug);
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const isPortalSubdomain = window.location.hostname.startsWith('portal.');

  // Redirect to login if not authenticated
  useEffect(() => {
    if (profile === null) {
      const authPath = isPortalSubdomain ? `/${gymSlug}/auth` : `/${gymSlug}/parent-portal/auth`;
      navigate(authPath, { replace: true });
    }
  }, [profile, navigate, gymSlug, isPortalSubdomain]);

  // Handle tab navigation from URL parameters
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const tab = searchParams.get('tab');
    if (tab && ['family', 'students', 'enrollments', 'payments', 'progress'].includes(tab)) {
      setActiveTab(tab);
    }
  }, [location.search]);

  const handleLogout = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error("Error logging out:", error);
      toast({
        title: "Error",
        description: "Failed to log out. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleTabNavigation = (tabValue: string) => {
    console.log(`Navigating to tab: ${tabValue}`);
    setActiveTab(tabValue);
  };

  return (
    <CartProvider>
      <div className="min-h-screen bg-hero-blue">
        <Helmet>
          <title>My Account | SparkMotion</title>
        </Helmet>
        
        {/* Header Bar */}
        <div className="bg-white/10 backdrop-blur-sm border-b border-white/20">
          <div className="container mx-auto px-4 py-4 flex justify-between items-center">
            <div className="flex items-center gap-4">
              <Button 
                variant="ghost" 
                onClick={() => {
                  const path = isPortalSubdomain ? `/${gymSlug}` : `/${gymSlug}/parent-portal`;
                  navigate(path);
                }} 
                className="flex items-center gap-2 text-white hover:bg-white/20"
              >
                <ArrowLeft size={18} />
                <span>Back</span>
              </Button>
              {gymData?.name && (
                <div className="text-white font-semibold text-lg">
                  {gymData.name}
                </div>
              )}
            </div>
            <Button 
              variant="ghost" 
              onClick={handleLogout} 
              className="flex items-center gap-2 text-white hover:bg-white/20"
            >
              <LogOut size={18} />
              <span>Logout</span>
            </Button>
          </div>
        </div>

        {/* Hero Section */}
        <div className="container mx-auto px-4 py-12 text-center">
          <h1 className="text-white text-4xl md:text-5xl font-bold mb-4 animate-fade-in-up">
            My Account
          </h1>
          <p className="text-white/90 text-xl md:text-2xl italic font-light animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
            Manage your family's information and activities
          </p>
        </div>

        {/* Main Content */}
        <div className="container mx-auto px-4 pb-12">
          <Card className="bg-white hover:bg-white rounded-2xl shadow-xl animate-scale-in">
            <Tabs value={activeTab} onValueChange={handleTabNavigation} className="w-full">
              <TabsList className={isMobile ? "flex flex-wrap h-auto m-4" : "grid grid-cols-5 m-4"}>
                <TabsTrigger value="family">Family</TabsTrigger>
                <TabsTrigger value="students">Children</TabsTrigger>
                <TabsTrigger value="enrollments">Enrollments</TabsTrigger>
                <TabsTrigger value="payments">Payments</TabsTrigger>
                <TabsTrigger value="progress">Progress</TabsTrigger>
              </TabsList>
              
              <TabsContent value="family" className="p-4 md:p-6">
                <FamilyHub onNavigateToTab={handleTabNavigation} />
              </TabsContent>

              <TabsContent value="students" className="p-4 md:p-6">
                <StudentsTab />
              </TabsContent>

              <TabsContent value="enrollments" className="p-4 md:p-6">
                <EnrollmentsTab />
              </TabsContent>
              
              <TabsContent value="payments" className="p-4 md:p-6">
                <PaymentManager />
              </TabsContent>
              
              <TabsContent value="progress" className="p-4 md:p-6">
                <SkillProgress />
                <RatingForm />
              </TabsContent>
            </Tabs>
          </Card>
        </div>
      </div>
    </CartProvider>
  );
}
