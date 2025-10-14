import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { CustomReportConfig, ChartType } from "@/types/CustomReport";
import { BarChart, LineChart, PieChart, AreaChart, ScatterChart } from "lucide-react";
import { useReportBuilderSettings } from "@/hooks/useReportBuilderSettings";

interface VisualizationStepProps {
  config: Partial<CustomReportConfig>;
  onUpdate: (updates: Partial<CustomReportConfig>) => void;
}

const chartTypes: { value: ChartType; label: string; icon: any }[] = [
  { value: "bar", label: "Bar Chart", icon: BarChart },
  { value: "line", label: "Line Chart", icon: LineChart },
  { value: "pie", label: "Pie Chart", icon: PieChart },
  { value: "area", label: "Area Chart", icon: AreaChart },
  { value: "scatter", label: "Scatter Plot", icon: ScatterChart },
];

export function VisualizationStep({ config, onUpdate }: VisualizationStepProps) {
  const { settings } = useReportBuilderSettings();
  const chartConfig = config.chart_config || null;
  const columns = config.columns || [];

  const enableChart = (enabled: boolean) => {
    if (enabled) {
      onUpdate({
        chart_config: {
          type: (settings?.default_chart_type as ChartType) || "bar",
          xAxis: "",
          yAxis: "",
          colors: settings?.chart_color_scheme,
        },
      });
    } else {
      onUpdate({ chart_config: undefined });
    }
  };

  const updateChartConfig = (updates: Partial<typeof chartConfig>) => {
    onUpdate({
      chart_config: {
        ...chartConfig,
        ...updates,
      } as any,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <Label>Enable Visualization</Label>
          <p className="text-sm text-muted-foreground">
            Add a chart to visualize your report data
          </p>
        </div>
        <Switch
          checked={!!chartConfig}
          onCheckedChange={enableChart}
        />
      </div>

      {chartConfig && (
        <div className="space-y-4 pt-4 border-t">
          <div className="space-y-2">
            <Label>Chart Type</Label>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
              {chartTypes.map((type) => {
                const Icon = type.icon;
                const isSelected = chartConfig.type === type.value;
                
                return (
                  <button
                    key={type.value}
                    onClick={() => updateChartConfig({ type: type.value })}
                    className={`flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-colors ${
                      isSelected
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/50"
                    }`}
                  >
                    <Icon className="h-6 w-6" />
                    <span className="text-sm">{type.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Chart Title</Label>
            <Input
              placeholder="Enter chart title"
              value={chartConfig.title || ""}
              onChange={(e) => updateChartConfig({ title: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>X-Axis</Label>
              <Select
                value={chartConfig.xAxis || ""}
                onValueChange={(value) => updateChartConfig({ xAxis: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select field" />
                </SelectTrigger>
                <SelectContent>
                  {columns.map((col, idx) => (
                    <SelectItem key={idx} value={col.alias || col.field}>
                      {col.alias || `${col.table}.${col.field}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Y-Axis</Label>
              <Select
                value={Array.isArray(chartConfig.yAxis) ? chartConfig.yAxis[0] : chartConfig.yAxis || ""}
                onValueChange={(value) => updateChartConfig({ yAxis: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select field" />
                </SelectTrigger>
                <SelectContent>
                  {columns.map((col, idx) => (
                    <SelectItem key={idx} value={col.alias || col.field}>
                      {col.alias || `${col.table}.${col.field}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      )}

      <div className="pt-4 border-t">
        <p className="text-sm text-muted-foreground">
          Preview your visualization in the next step
        </p>
      </div>
    </div>
  );
}
