import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Play, Loader2 } from "lucide-react";
import { CustomReportConfig } from "@/types/CustomReport";
import { ReportResults } from "./ReportResults";
import { ReportChart } from "./ReportChart";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface ReportViewerProps {
  report: CustomReportConfig;
  onBack: () => void;
}

interface ReportData {
  data: any[];
  columns: any[];
  report_info: {
    name: string;
    description?: string;
    executed_at: string;
    row_count: number;
  };
}

export function ReportViewer({ report, onBack }: ReportViewerProps) {
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const { toast } = useToast();

  const executeReport = async () => {
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch(
        "https://iaxqiebomkbwebxhzqcb.supabase.co/functions/v1/execute-custom-report",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${session?.access_token}`,
          },
          body: JSON.stringify({ reportId: report.id }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to execute report");
      }

      const result = await response.json();
      setReportData(result);

      toast({
        title: "Success",
        description: "Report executed successfully",
      });
    } catch (error) {
      console.error("Error executing report:", error);
      toast({
        title: "Error",
        description: "Failed to execute report",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    executeReport();
  }, [report.id]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Reports
        </Button>
        <Button onClick={executeReport} disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Running...
            </>
          ) : (
            <>
              <Play className="h-4 w-4 mr-2" />
              Run Report
            </>
          )}
        </Button>
      </div>

      {loading && !reportData && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      )}

      {reportData && (
        <div className="space-y-6">
          {report.chart_config && (
            <ReportChart data={reportData.data} config={report.chart_config} />
          )}
          
          <ReportResults
            data={reportData.data}
            columns={reportData.columns}
            reportInfo={reportData.report_info}
          />
        </div>
      )}
    </div>
  );
}
