
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, AlertCircle } from "lucide-react";
import { cn } from '@/lib/utils';

interface MetricsCardProps {
  title: string;
  value: number | null;
  loading: boolean;
  error: string | null;
  changeValue: number | null;
  format?: (value: number) => string;
}

export function MetricsCard({ 
  title, 
  value, 
  loading, 
  error, 
  changeValue, 
  format = (v) => `${v}`
}: MetricsCardProps) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex items-center space-x-2">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            <span className="text-muted-foreground text-sm">Loading...</span>
          </div>
        ) : error ? (
          <div className="flex items-center space-x-2 text-destructive">
            <AlertCircle className="h-5 w-5" />
            <span className="text-sm">{error}</span>
          </div>
        ) : (
          <>
            <div className="text-2xl font-bold">
              {value !== null ? format(value) : '0'}
            </div>
            {changeValue !== null ? (
              <p className={cn(
                "text-xs",
                changeValue >= 0 ? "text-green-600" : "text-red-600"
              )}>
                {changeValue >= 0 ? '↑' : '↓'} {Math.abs(changeValue).toFixed(1)}% vs last month
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">N/A vs last month</p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
