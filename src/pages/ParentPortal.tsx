
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ParentDashboard } from "@/components/parent-portal/ParentDashboard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { EnrollmentManager } from "@/components/parent-portal/EnrollmentManager";
import { PaymentManager } from "@/components/parent-portal/PaymentManager";
import { SkillProgress } from "@/components/parent-portal/SkillProgress";
import { ProfileManager } from "@/components/parent-portal/ProfileManager";
import { useState } from "react";
import { Helmet } from "react-helmet";
import { useAuth } from "@/contexts/AuthContext";

export default function ParentPortal() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("dashboard");

  return (
    <DashboardLayout>
      <Helmet>
        <title>Parent Portal | SparkMotion</title>
      </Helmet>
      
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Parent Portal</h1>
          <p className="text-muted-foreground mt-2">
            Manage enrollments, track progress, and handle payments for your children.
          </p>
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
              <EnrollmentManager />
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
