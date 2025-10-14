import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Play, 
  Edit, 
  Trash2, 
  Copy, 
  Star, 
  Search,
  MoreVertical,
  Calendar
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { CustomReportConfig } from "@/types/CustomReport";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import { ReportViewer } from "./ReportViewer";

interface CustomReportsGalleryProps {
  onEditReport: (report: CustomReportConfig) => void;
}

export function CustomReportsGallery({ onEditReport }: CustomReportsGalleryProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [viewingReport, setViewingReport] = useState<CustomReportConfig | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: reports, isLoading } = useQuery({
    queryKey: ['custom-reports'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('custom_reports')
        .select('*')
        .order('updated_at', { ascending: false });
      
      if (error) throw error;
      return data as unknown as CustomReportConfig[];
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (reportId: string) => {
      const { error } = await supabase
        .from('custom_reports')
        .delete()
        .eq('id', reportId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['custom-reports'] });
      toast({
        title: "Report deleted",
        description: "The report has been successfully deleted.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete report. Please try again.",
        variant: "destructive",
      });
    }
  });

  const toggleFavoriteMutation = useMutation({
    mutationFn: async ({ reportId, isFavorite }: { reportId: string; isFavorite: boolean }) => {
      const { error } = await supabase
        .from('custom_reports')
        .update({ is_favorite: !isFavorite })
        .eq('id', reportId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['custom-reports'] });
    }
  });

  const duplicateMutation = useMutation({
    mutationFn: async (report: CustomReportConfig) => {
      const { data: userData } = await supabase.auth.getUser();
      const { data: userGym } = await supabase
        .from("users")
        .select("gym_id")
        .eq("id", userData.user?.id)
        .single();

      const duplicateData = {
        name: `${report.name} (Copy)`,
        description: report.description,
        report_type: report.report_type,
        data_sources: report.data_sources,
        columns: report.columns,
        filters: report.filters,
        grouping: report.grouping,
        sorting: report.sorting,
        chart_config: report.chart_config,
        schedule: report.schedule,
        is_template: false,
        is_favorite: false,
        gym_id: userGym?.gym_id,
        created_by: userData.user?.id,
      };

      const { error } = await supabase
        .from("custom_reports")
        .insert(duplicateData as any);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['custom-reports'] });
      toast({
        title: "Report duplicated",
        description: "The report has been successfully duplicated.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to duplicate report. Please try again.",
        variant: "destructive",
      });
    }
  });

  const filteredReports = reports?.filter(report => 
    report.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    report.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (viewingReport) {
    return <ReportViewer report={viewingReport} onBack={() => setViewingReport(null)} />;
  }

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Loading reports...</p>
      </div>
    );
  }

  if (!reports || reports.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center py-12">
            <p className="text-muted-foreground mb-4">No custom reports yet</p>
            <p className="text-sm text-muted-foreground">
              Create your first custom report or start from a template
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search reports..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredReports?.map((report) => (
          <Card key={report.id} className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1">
                  <CardTitle className="text-lg flex items-center gap-2">
                    {report.name}
                    {report.is_favorite && (
                      <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    )}
                  </CardTitle>
                  {report.description && (
                    <CardDescription className="mt-1.5 line-clamp-2">
                      {report.description}
                    </CardDescription>
                  )}
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => onEditReport(report)}>
                      <Edit className="h-4 w-4 mr-2" />
                      Edit
                    </DropdownMenuItem>
                    <DropdownMenuItem 
                      onClick={() => toggleFavoriteMutation.mutate({
                        reportId: report.id!,
                        isFavorite: report.is_favorite || false
                      })}
                    >
                      <Star className="h-4 w-4 mr-2" />
                      {report.is_favorite ? 'Remove from favorites' : 'Add to favorites'}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => duplicateMutation.mutate(report)}>
                      <Copy className="h-4 w-4 mr-2" />
                      Duplicate
                    </DropdownMenuItem>
                    <DropdownMenuItem 
                      onClick={() => report.id && deleteMutation.mutate(report.id)}
                      className="text-destructive"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Badge variant="outline">{report.report_type}</Badge>
                {report.last_run_at && (
                  <div className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    <span>
                      Last run {formatDistanceToNow(new Date(report.last_run_at), { addSuffix: true })}
                    </span>
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="default" 
                  size="sm" 
                  className="flex-1"
                  onClick={() => setViewingReport(report)}
                >
                  <Play className="h-3 w-3 mr-1" />
                  Run Report
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => onEditReport(report)}
                >
                  <Edit className="h-3 w-3" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
