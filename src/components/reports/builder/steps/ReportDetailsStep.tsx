import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CustomReportConfig, ReportType } from "@/types/CustomReport";

interface ReportDetailsStepProps {
  config: Partial<CustomReportConfig>;
  onUpdate: (updates: Partial<CustomReportConfig>) => void;
}

const reportTypes: { value: ReportType; label: string; description: string }[] = [
  { value: "enrollment", label: "Enrollment", description: "Student enrollment metrics and trends" },
  { value: "revenue", label: "Revenue", description: "Financial performance and revenue analysis" },
  { value: "attendance", label: "Attendance", description: "Class attendance tracking and patterns" },
  { value: "performance", label: "Performance", description: "Student progress and skill tracking" },
  { value: "financial", label: "Financial", description: "Comprehensive financial reporting" },
  { value: "custom", label: "Custom", description: "Build your own custom report" },
];

export function ReportDetailsStep({ config, onUpdate }: ReportDetailsStepProps) {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="report-name">Report Name *</Label>
        <Input
          id="report-name"
          placeholder="e.g., Monthly Revenue Summary"
          value={config.name || ""}
          onChange={(e) => onUpdate({ name: e.target.value })}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="report-description">Description</Label>
        <Textarea
          id="report-description"
          placeholder="Describe what this report will show..."
          value={config.description || ""}
          onChange={(e) => onUpdate({ description: e.target.value })}
          rows={3}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="report-type">Report Type *</Label>
        <Select
          value={config.report_type || "custom"}
          onValueChange={(value) => onUpdate({ report_type: value as ReportType })}
        >
          <SelectTrigger id="report-type">
            <SelectValue placeholder="Select report type" />
          </SelectTrigger>
          <SelectContent>
            {reportTypes.map((type) => (
              <SelectItem key={type.value} value={type.value}>
                <div className="flex flex-col items-start">
                  <span className="font-medium">{type.label}</span>
                  <span className="text-xs text-muted-foreground">{type.description}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
