
import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ReportsDashboard } from "@/components/reports/ReportsDashboard";
import TopClassesWidget from "@/components/reports/TopClassesWidget";
import { supabase } from "@/integrations/supabase/client";

const Reports = () => {
  const [gymId, setGymId] = useState<string | null>(null);
  
  useEffect(() => {
    document.title = "Reports - SparkMotion";
    
    // Fetch the current user's gym ID
    const fetchUserGymId = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase
          .from('users')
          .select('gym_id')
          .eq('id', user.id)
          .single();
          
        if (data) {
          setGymId(data.gym_id);
        }
      }
    };
    
    fetchUserGymId();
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
          <TopClassesWidget gymId={gymId} />
          {/* Original ReportsDashboard component */}
          <div className="md:col-span-2">
            <ReportsDashboard />
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Reports;
