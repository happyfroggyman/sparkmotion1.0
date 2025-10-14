import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { CustomReportConfig } from "@/types/CustomReport";
import { Database, Users, Calendar, DollarSign, TrendingUp, Package } from "lucide-react";

interface DataSourcesStepProps {
  config: Partial<CustomReportConfig>;
  onUpdate: (updates: Partial<CustomReportConfig>) => void;
}

const availableDataSources = [
  {
    id: "students",
    label: "Students",
    description: "Student profiles and information",
    icon: Users,
  },
  {
    id: "enrollments",
    label: "Enrollments",
    description: "Class enrollment records",
    icon: Calendar,
  },
  {
    id: "payments",
    label: "Payments",
    description: "Payment transactions and history",
    icon: DollarSign,
  },
  {
    id: "classes",
    label: "Classes",
    description: "Class schedules and details",
    icon: Database,
  },
  {
    id: "attendance",
    label: "Attendance",
    description: "Attendance tracking records",
    icon: TrendingUp,
  },
  {
    id: "inventory_items",
    label: "Inventory",
    description: "Inventory items and stock",
    icon: Package,
  },
];

export function DataSourcesStep({ config, onUpdate }: DataSourcesStepProps) {
  const selectedSources = config.data_sources || [];

  const toggleSource = (sourceId: string) => {
    const newSources = selectedSources.includes(sourceId)
      ? selectedSources.filter((id) => id !== sourceId)
      : [...selectedSources, sourceId];
    onUpdate({ data_sources: newSources });
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Select the data sources you want to include in your report. You can select multiple sources.
      </p>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {availableDataSources.map((source) => {
          const Icon = source.icon;
          const isSelected = selectedSources.includes(source.id);
          
          return (
            <div
              key={source.id}
              className={`flex items-start space-x-3 p-4 rounded-lg border-2 cursor-pointer transition-colors ${
                isSelected
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/50"
              }`}
              onClick={() => toggleSource(source.id)}
            >
              <Checkbox
                id={source.id}
                checked={isSelected}
                onCheckedChange={() => toggleSource(source.id)}
              />
              <div className="flex-1 space-y-1">
                <div className="flex items-center gap-2">
                  <Icon className="h-4 w-4" />
                  <Label htmlFor={source.id} className="cursor-pointer font-medium">
                    {source.label}
                  </Label>
                </div>
                <p className="text-sm text-muted-foreground">{source.description}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
