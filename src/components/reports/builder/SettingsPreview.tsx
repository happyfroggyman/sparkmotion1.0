import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "lucide-react";
import { ReportBuilderSettings } from "@/hooks/useReportBuilderSettings";
import { format as formatDate } from "date-fns";

interface SettingsPreviewProps {
  settings: Partial<ReportBuilderSettings>;
}

export const SettingsPreview = ({ settings }: SettingsPreviewProps) => {
  const sampleData = {
    date: new Date(),
    currency: 1234.567,
    number: 98.7654,
    percentage: 0.856,
  };

  const formatCurrency = (value: number) => {
    const currency = settings.currency_format || "USD";
    const decimals = settings.number_decimals ?? 2;
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(value);
  };

  const formatNumber = (value: number) => {
    const decimals = settings.number_decimals ?? 2;
    return new Intl.NumberFormat("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(value);
  };

  const formatPercentage = (value: number) => {
    const decimals = settings.number_decimals ?? 2;
    return `${(value * 100).toFixed(decimals)}%`;
  };

  const formatDateTime = () => {
    const dateFormat = settings.date_format || "MM/DD/YYYY";
    const timeFormat = settings.time_format || "12h";

    let fnsFormat = dateFormat
      .replace(/DD/g, "dd")
      .replace(/YYYY/g, "yyyy")
      .replace(/MMM/g, "MMM");

    if (timeFormat === "12h") {
      fnsFormat += " h:mm a";
    } else {
      fnsFormat += " HH:mm";
    }

    return formatDate(sampleData.date, fnsFormat);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Settings Preview</CardTitle>
        <CardDescription>
          See how your settings will affect report formatting
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Date & Time Preview */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Calendar className="h-4 w-4" />
            Date & Time Format
          </div>
          <div className="p-3 bg-muted rounded-lg">
            <p className="text-lg font-mono">{formatDateTime()}</p>
          </div>
        </div>

        {/* Number Formatting Preview */}
        <div className="space-y-2">
          <p className="text-sm font-medium">Number Formats</p>
          <div className="grid gap-2">
            <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
              <span className="text-sm text-muted-foreground">Currency:</span>
              <span className="font-mono">{formatCurrency(sampleData.currency)}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
              <span className="text-sm text-muted-foreground">Number:</span>
              <span className="font-mono">{formatNumber(sampleData.number)}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
              <span className="text-sm text-muted-foreground">Percentage:</span>
              <span className="font-mono">{formatPercentage(sampleData.percentage)}</span>
            </div>
          </div>
        </div>

        {/* Chart Colors Preview */}
        {settings.chart_color_scheme && settings.chart_color_scheme.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium">Chart Color Scheme</p>
            <div className="flex gap-2 flex-wrap">
              {settings.chart_color_scheme.map((color, index) => (
                <div
                  key={index}
                  className="w-12 h-12 rounded border-2 border-border"
                  style={{ backgroundColor: color }}
                  title={color}
                />
              ))}
            </div>
          </div>
        )}

        {/* Email Settings Preview */}
        {settings.default_email_recipients && settings.default_email_recipients.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium">Email Recipients</p>
            <div className="flex flex-wrap gap-2">
              {settings.default_email_recipients.map((email) => (
                <Badge key={email} variant="secondary">
                  {email}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Report Defaults */}
        <div className="space-y-2">
          <p className="text-sm font-medium">Report Defaults</p>
          <div className="grid gap-2">
            <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
              <span className="text-sm text-muted-foreground">Type:</span>
              <Badge variant="outline">{settings.default_report_type || "custom"}</Badge>
            </div>
            <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
              <span className="text-sm text-muted-foreground">Date Range:</span>
              <Badge variant="outline">
                {settings.default_date_range?.replace(/_/g, " ") || "last 30 days"}
              </Badge>
            </div>
            <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
              <span className="text-sm text-muted-foreground">Result Limit:</span>
              <Badge variant="outline">{settings.default_result_limit || 1000} rows</Badge>
            </div>
            {settings.default_chart_type && (
              <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                <span className="text-sm text-muted-foreground">Chart Type:</span>
                <Badge variant="outline">{settings.default_chart_type}</Badge>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
