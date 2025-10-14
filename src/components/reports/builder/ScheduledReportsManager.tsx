import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { CustomReportConfig } from "@/types/CustomReport";
import { Calendar, Clock, Mail, Loader2, Edit } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ScheduledReportsManagerProps {
  onEditReport: (report: CustomReportConfig) => void;
}

export function ScheduledReportsManager({ onEditReport }: ScheduledReportsManagerProps) {
  const [reports, setReports] = useState<CustomReportConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchScheduledReports();
  }, []);

  const fetchScheduledReports = async () => {
    try {
      const { data, error } = await supabase
        .from("custom_reports")
        .select("*")
        .not("schedule", "is", null)
        .order("updated_at", { ascending: false });

      if (error) throw error;
      setReports(data as any);
    } catch (error) {
      console.error("Error fetching scheduled reports:", error);
      toast({
        title: "Error",
        description: "Failed to load scheduled reports",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleScheduleActive = async (reportId: string, currentStatus: boolean) => {
    try {
      const report = reports.find((r) => r.id === reportId);
      if (!report?.schedule) return;

      const { error } = await supabase
        .from("custom_reports")
        .update({
          schedule: {
            ...report.schedule,
            is_active: !currentStatus,
          },
        })
        .eq("id", reportId);

      if (error) throw error;

      await fetchScheduledReports();
      toast({
        title: "Success",
        description: `Schedule ${!currentStatus ? "enabled" : "disabled"}`,
      });
    } catch (error) {
      console.error("Error toggling schedule:", error);
      toast({
        title: "Error",
        description: "Failed to update schedule",
        variant: "destructive",
      });
    }
  };

  const getFrequencyLabel = (frequency: string) => {
    return frequency.charAt(0).toUpperCase() + frequency.slice(1);
  };

  const getDayLabel = (frequency: string, schedule: any) => {
    if (frequency === "weekly" && schedule.day_of_week !== undefined) {
      const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
      return days[schedule.day_of_week];
    }
    if (frequency === "monthly" && schedule.day_of_month) {
      return `Day ${schedule.day_of_month}`;
    }
    return "";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (reports.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center py-12">
            <Calendar className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground mb-2">No scheduled reports yet</p>
            <p className="text-sm text-muted-foreground">
              Add a schedule to any report to have it automatically run and delivered
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {reports.map((report) => {
        const schedule = report.schedule;
        if (!schedule) return null;

        return (
          <Card key={report.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <CardTitle className="flex items-center gap-2">
                    {report.name}
                    <Badge variant={schedule.is_active ? "default" : "secondary"}>
                      {schedule.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </CardTitle>
                  {report.description && (
                    <CardDescription>{report.description}</CardDescription>
                  )}
                </div>
                <Button variant="outline" size="sm" onClick={() => onEditReport(report)}>
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <div className="font-medium">
                        {getFrequencyLabel(schedule.frequency)}
                      </div>
                      {getDayLabel(schedule.frequency, schedule) && (
                        <div className="text-muted-foreground">
                          {getDayLabel(schedule.frequency, schedule)}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <div className="font-medium">At {schedule.time_of_day}</div>
                      <div className="text-muted-foreground">Local time</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <div className="font-medium">
                        {schedule.email_recipients.length} recipient
                        {schedule.email_recipients.length !== 1 ? "s" : ""}
                      </div>
                      <div className="text-muted-foreground">Email delivery</div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                  <span className="text-sm font-medium">Schedule Active</span>
                  <Switch
                    checked={schedule.is_active}
                    onCheckedChange={() =>
                      toggleScheduleActive(report.id!, schedule.is_active)
                    }
                  />
                </div>

                {schedule.email_recipients.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-sm font-medium">Recipients:</div>
                    <div className="flex flex-wrap gap-2">
                      {schedule.email_recipients.map((email) => (
                        <Badge key={email} variant="secondary">
                          {email}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
