import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Play, Loader2, Mail } from "lucide-react";
import { CustomReportConfig } from "@/types/CustomReport";
import { ReportResults } from "./ReportResults";
import { ReportChart } from "./ReportChart";
import { EmailPreviewDialog } from "./EmailPreviewDialog";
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
  const [emailPreviewOpen, setEmailPreviewOpen] = useState(false);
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
        const errorData = await response.json().catch(() => ({}));
        const errorMessage = errorData.error || "Failed to execute report";
        throw new Error(errorMessage);
      }

      const result = await response.json();
      setReportData(result);

      toast({
        title: "Success",
        description: "Report executed successfully",
      });
    } catch (error: any) {
      console.error("Error executing report:", error);
      const errorMessage = error?.message || "Failed to execute report";
      toast({
        title: "Error Executing Report",
        description: errorMessage,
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
        <div className="flex gap-2">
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
          {reportData && (
            <Button
              onClick={() => setEmailPreviewOpen(true)}
              variant="outline"
            >
              <Mail className="h-4 w-4 mr-2" />
              Email Preview
            </Button>
          )}
        </div>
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

      {reportData && (
        <EmailPreviewDialog
          open={emailPreviewOpen}
          onOpenChange={setEmailPreviewOpen}
          reportName={report.name}
          reportData={reportData}
          scheduleRecipients={report.schedule?.email_recipients}
        />
      )}
    </div>
  );
}
