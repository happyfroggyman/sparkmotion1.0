
import { useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ReportsDashboard } from "@/components/reports/ReportsDashboard";
import { ClassDistributionChart } from "@/components/reports/ClassDistributionChart";

const Reports = () => {
  useEffect(() => {
    document.title = "Reports - SparkMotion";
  }, []);

  return (
    <DashboardLayout>
      <div className="container py-6 space-y-6">
        <div className="flex flex-col gap-2">
          <h1>Analytics & Reports</h1>
          <p className="text-muted-foreground">
            Detailed insights on enrollment, revenue, student progress, and staff performance
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <ClassDistributionChart />
          <div className="h-64 border rounded-lg flex items-center justify-center">
            <p className="text-muted-foreground">Other reports coming soon</p>
          </div>
        </div>
        
        <ReportsDashboard />
      </div>
    </DashboardLayout>
  );
};

export default Reports;
