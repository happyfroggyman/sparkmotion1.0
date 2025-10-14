import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CustomReportConfig } from "@/types/CustomReport";
import { FileText, Database, Filter, BarChart } from "lucide-react";

interface PreviewStepProps {
  config: Partial<CustomReportConfig>;
}

export function PreviewStep({ config }: PreviewStepProps) {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle>{config.name || "Untitled Report"}</CardTitle>
              <CardDescription>{config.description || "No description provided"}</CardDescription>
            </div>
            <Badge variant="outline">{config.report_type || "custom"}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Database className="h-4 w-4" />
              Data Sources ({config.data_sources?.length || 0})
            </div>
            <div className="flex flex-wrap gap-2">
              {config.data_sources?.map((source) => (
                <Badge key={source} variant="secondary">
                  {source}
                </Badge>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium">
              <FileText className="h-4 w-4" />
              Columns ({config.columns?.length || 0})
            </div>
            <div className="space-y-2">
              {config.columns?.map((col, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2 bg-muted rounded"
                >
                  <span className="text-sm font-medium">
                    {col.alias || col.field}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {col.table}.{col.field}
                    {col.aggregation !== "none" && ` (${col.aggregation})`}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {config.filters && config.filters.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Filter className="h-4 w-4" />
                Filters ({config.filters.length})
              </div>
              <div className="space-y-2">
                {config.filters.map((filter, idx) => (
                  <div key={idx} className="space-y-1">
                    {idx > 0 && (
                      <div className="text-xs font-medium text-muted-foreground">
                        {filter.logicalOperator}
                      </div>
                    )}
                    <div className="p-2 bg-muted rounded text-sm">
                      {filter.table}.{filter.field} {filter.operator}{" "}
                      {filter.value && `"${filter.value}"`}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {config.chart_config && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-medium">
                <BarChart className="h-4 w-4" />
                Visualization
              </div>
              <div className="p-4 bg-muted rounded space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Chart Type:</span>
                  <Badge>{config.chart_config.type}</Badge>
                </div>
                {config.chart_config.title && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Title:</span>
                    <span className="text-sm font-medium">{config.chart_config.title}</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-sm">X-Axis:</span>
                  <span className="text-sm font-medium">{config.chart_config.xAxis}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Y-Axis:</span>
                  <span className="text-sm font-medium">
                    {Array.isArray(config.chart_config.yAxis) 
                      ? config.chart_config.yAxis.join(", ")
                      : config.chart_config.yAxis}
                  </span>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
