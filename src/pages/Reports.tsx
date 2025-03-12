
import { useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ReportsDashboard } from "@/components/reports/ReportsDashboard";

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
        
        <ReportsDashboard />
      </div>
    </DashboardLayout>
  );
};

export default Reports;
