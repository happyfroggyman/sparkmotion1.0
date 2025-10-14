
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ReportsDashboard } from "@/components/reports/ReportsDashboard";
import { Button } from "@/components/ui/button";
import { Sparkles } from "lucide-react";

const Reports = () => {
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "Reports - SparkMotion";
  }, []);

  return (
    <DashboardLayout>
      <div className="container py-6 space-y-6">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h1>Analytics & Reports</h1>
            <p className="text-muted-foreground">
              Detailed insights on enrollment, revenue, student progress, and staff performance
            </p>
          </div>
          <Button 
            onClick={() => navigate('/report-builder')}
            className="gap-2"
          >
            <Sparkles className="h-4 w-4" />
            Custom Report Builder
          </Button>
        </div>
        
        <ReportsDashboard />
      </div>
    </DashboardLayout>
  );
};

export default Reports;
