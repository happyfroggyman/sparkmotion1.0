import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ArrowRight, Save, X } from "lucide-react";
import { CustomReportConfig } from "@/types/CustomReport";
import { Progress } from "@/components/ui/progress";

interface ReportBuilderWizardProps {
  initialConfig: CustomReportConfig | null;
  onClose: () => void;
}

export function ReportBuilderWizard({ initialConfig, onClose }: ReportBuilderWizardProps) {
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

  const totalSteps = 6;
  const progress = (step / totalSteps) * 100;

  const steps = [
    { number: 1, title: "Report Details", description: "Name and type" },
    { number: 2, title: "Data Sources", description: "Select tables" },
    { number: 3, title: "Columns", description: "Choose fields" },
    { number: 4, title: "Filters", description: "Add conditions" },
    { number: 5, title: "Visualization", description: "Charts and grouping" },
    { number: 6, title: "Preview & Save", description: "Review report" },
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

  const handleSave = () => {
    // TODO: Implement save functionality
    console.log("Saving report:", config);
    onClose();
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
              {/* TODO: Implement step-specific components */}
              <div className="flex items-center justify-center h-full text-muted-foreground">
                <p>Step {step} content coming soon...</p>
              </div>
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
