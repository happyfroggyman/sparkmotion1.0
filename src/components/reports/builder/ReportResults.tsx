import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Download, Calendar } from "lucide-react";
import { FormatType } from "@/types/CustomReport";
import { useReportBuilderSettings } from "@/hooks/useReportBuilderSettings";
import { format as formatDate } from "date-fns";

interface ReportResultsProps {
  data: any[];
  columns: Array<{
    field: string;
    alias?: string;
    format?: FormatType;
  }>;
  reportInfo: {
    name: string;
    description?: string;
    executed_at: string;
    row_count: number;
  };
  onExport?: () => void;
}

export function ReportResults({ data, columns, reportInfo, onExport }: ReportResultsProps) {
  const { settings } = useReportBuilderSettings();

  const formatValue = (value: any, format?: FormatType) => {
    if (value === null || value === undefined) return "-";

    switch (format) {
      case "currency": {
        const currency = settings?.currency_format || "USD";
        const decimals = settings?.number_decimals ?? 2;
        return new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: currency,
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        }).format(value);
      }
      case "percentage": {
        const decimals = settings?.number_decimals ?? 2;
        return `${(value * 100).toFixed(decimals)}%`;
      }
      case "number": {
        const decimals = settings?.number_decimals ?? 2;
        return new Intl.NumberFormat("en-US", {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        }).format(value);
      }
      case "date": {
        const dateFormat = settings?.date_format || "MM/DD/YYYY";
        const dateValue = new Date(value);
        
        // Convert our format to date-fns format
        let fnsFormat = dateFormat
          .replace(/DD/g, "dd")
          .replace(/YYYY/g, "yyyy")
          .replace(/MMM/g, "MMM");
        
        return formatDate(dateValue, fnsFormat);
      }
      default:
        return String(value);
    }
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    const dateFormat = settings?.date_format || "MM/DD/YYYY";
    const timeFormat = settings?.time_format || "12h";

    // Convert date format
    let fnsFormat = dateFormat
      .replace(/DD/g, "dd")
      .replace(/YYYY/g, "yyyy")
      .replace(/MMM/g, "MMM");

    // Add time format
    if (timeFormat === "12h") {
      fnsFormat += " h:mm a";
    } else {
      fnsFormat += " HH:mm";
    }

    return formatDate(date, fnsFormat);
  };

  const exportToCSV = () => {
    const headers = columns.map((col) => col.alias || col.field);
    const rows = data.map((row) =>
      columns.map((col) => {
        const key = col.alias || col.field;
        return row[key];
      })
    );

    const csv = [
      headers.join(","),
      ...rows.map((row) => row.join(",")),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${reportInfo.name.replace(/\s+/g, "_")}_${new Date().toISOString()}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle>{reportInfo.name}</CardTitle>
            {reportInfo.description && (
              <CardDescription>{reportInfo.description}</CardDescription>
            )}
          </div>
          <Button variant="outline" size="sm" onClick={exportToCSV}>
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <Calendar className="h-4 w-4" />
            {formatDateTime(reportInfo.executed_at)}
          </div>
          <Badge variant="secondary">{reportInfo.row_count} rows</Badge>
        </div>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            No data found for this report
          </div>
        ) : (
          <div className="border rounded-lg overflow-hidden">
            <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
              <Table>
                <TableHeader className="sticky top-0 bg-background">
                  <TableRow>
                    {columns.map((col, idx) => (
                      <TableHead key={idx} className="font-semibold">
                        {col.alias || col.field}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.map((row, rowIdx) => (
                    <TableRow key={rowIdx}>
                      {columns.map((col, colIdx) => {
                        const key = col.alias || col.field;
                        return (
                          <TableCell key={colIdx}>
                            {formatValue(row[key], col.format)}
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
