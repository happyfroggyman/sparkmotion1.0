import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ArrowRight, Save, X } from "lucide-react";
import { CustomReportConfig } from "@/types/CustomReport";
import { Progress } from "@/components/ui/progress";
import { ReportDetailsStep } from "./steps/ReportDetailsStep";
import { DataSourcesStep } from "./steps/DataSourcesStep";
import { ColumnsStep } from "./steps/ColumnsStep";
import { FiltersStep } from "./steps/FiltersStep";
import { VisualizationStep } from "./steps/VisualizationStep";
import { ScheduleStep } from "./steps/ScheduleStep";
import { PreviewStep } from "./steps/PreviewStep";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useReportBuilderSettings } from "@/hooks/useReportBuilderSettings";

interface ReportBuilderWizardProps {
  initialConfig: CustomReportConfig | null;
  onClose: () => void;
}

export function ReportBuilderWizard({ initialConfig, onClose }: ReportBuilderWizardProps) {
  const { settings } = useReportBuilderSettings();
  const [step, setStep] = useState(1);
  const [config, setConfig] = useState<Partial<CustomReportConfig>>(
    initialConfig || {
      name: "",
      report_type: "custom",
      data_sources: [],
      columns: [],
      filters: [],
    }
  );

  // Apply default settings when creating a new report
  useEffect(() => {
    if (!initialConfig && settings) {
      setConfig((prev) => ({
        ...prev,
        report_type: settings.default_report_type as any,
      }));
    }
  }, [settings, initialConfig]);

  const totalSteps = 7;
  const progress = (step / totalSteps) * 100;

  const steps = [
    { number: 1, title: "Report Details", description: "Name and type" },
    { number: 2, title: "Data Sources", description: "Select tables" },
    { number: 3, title: "Columns", description: "Choose fields" },
    { number: 4, title: "Filters", description: "Add conditions" },
    { number: 5, title: "Visualization", description: "Charts and grouping" },
    { number: 6, title: "Schedule", description: "Automated delivery" },
    { number: 7, title: "Preview & Save", description: "Review report" },
  ];

  const handleNext = () => {
    if (step < totalSteps) {
      setStep(step + 1);
    }
  };

  const handlePrevious = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const { toast } = useToast();

  const updateConfig = (updates: Partial<CustomReportConfig>) => {
    setConfig({ ...config, ...updates });
  };

  const handleSave = async () => {
    if (!config.name) {
      toast({
        title: "Error",
        description: "Please enter a report name",
        variant: "destructive",
      });
      return;
    }

    if (!config.data_sources || config.data_sources.length === 0) {
      toast({
        title: "Error",
        description: "Please select at least one data source",
        variant: "destructive",
      });
      return;
    }

    if (!config.columns || config.columns.length === 0) {
      toast({
        title: "Error",
        description: "Please add at least one column",
        variant: "destructive",
      });
      return;
    }

    try {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;

      const { data: userGym } = await supabase
        .from("users")
        .select("gym_id")
        .eq("id", userId)
        .single();

      const reportData = {
        name: config.name!,
        description: config.description,
        report_type: config.report_type!,
        data_sources: config.data_sources as any,
        columns: config.columns as any,
        filters: config.filters as any,
        grouping: config.grouping as any,
        sorting: config.sorting as any,
        chart_config: config.chart_config as any,
        schedule: config.schedule as any,
        is_template: config.is_template || false,
        is_favorite: config.is_favorite || false,
        gym_id: userGym?.gym_id!,
        created_by: userId!,
      };

      if (initialConfig?.id) {
        await supabase
          .from("custom_reports")
          .update(reportData)
          .eq("id", initialConfig.id);
        
        toast({
          title: "Success",
          description: "Report updated successfully",
        });
      } else {
        await supabase
          .from("custom_reports")
          .insert(reportData);
        
        toast({
          title: "Success",
          description: "Report created successfully",
        });
      }

      onClose();
    } catch (error) {
      console.error("Error saving report:", error);
      toast({
        title: "Error",
        description: "Failed to save report",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">
            {initialConfig ? "Edit Report" : "Create New Report"}
          </h2>
          <p className="text-muted-foreground">
            Step {step} of {totalSteps}: {steps[step - 1].title}
          </p>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      <Progress value={progress} className="w-full" />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Step Navigation */}
        <div className="space-y-2">
          {steps.map((s) => (
            <button
              key={s.number}
              onClick={() => setStep(s.number)}
              className={`w-full text-left p-3 rounded-lg transition-colors ${
                s.number === step
                  ? "bg-primary text-primary-foreground"
                  : s.number < step
                  ? "bg-muted hover:bg-muted/80"
                  : "hover:bg-muted/50"
              }`}
            >
              <div className="font-medium">{s.title}</div>
              <div className={`text-sm ${s.number === step ? "text-primary-foreground/80" : "text-muted-foreground"}`}>
                {s.description}
              </div>
            </button>
          ))}
        </div>

        {/* Step Content */}
        <div className="lg:col-span-3">
          <Card>
            <CardHeader>
              <CardTitle>{steps[step - 1].title}</CardTitle>
              <CardDescription>{steps[step - 1].description}</CardDescription>
            </CardHeader>
            <CardContent className="min-h-[400px]">
              {step === 1 && <ReportDetailsStep config={config} onUpdate={updateConfig} />}
              {step === 2 && <DataSourcesStep config={config} onUpdate={updateConfig} />}
              {step === 3 && <ColumnsStep config={config} onUpdate={updateConfig} />}
              {step === 4 && <FiltersStep config={config} onUpdate={updateConfig} />}
              {step === 5 && <VisualizationStep config={config} onUpdate={updateConfig} />}
              {step === 6 && <ScheduleStep config={config} onUpdate={updateConfig} />}
              {step === 7 && <PreviewStep config={config} />}
            </CardContent>
          </Card>

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between mt-6">
            <Button
              variant="outline"
              onClick={handlePrevious}
              disabled={step === 1}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Previous
            </Button>

            <div className="flex gap-2">
              {step === totalSteps ? (
                <Button onClick={handleSave}>
                  <Save className="h-4 w-4 mr-2" />
                  Save Report
                </Button>
              ) : (
                <Button onClick={handleNext}>
                  Next
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
