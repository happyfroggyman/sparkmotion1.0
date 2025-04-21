
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Loader2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface CapacityCardProps {
  loading: boolean;
  error: string | null;
  capacity: number | null;
  percentageChange: number | null;
}

export function CapacityCard({ loading, error, capacity, percentageChange }: CapacityCardProps) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Class Capacity</CardTitle>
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
            <div className="text-2xl font-bold">{capacity?.toFixed(1) || '0'}%</div>
            {percentageChange !== null ? (
              <p className={cn(
                "text-xs",
                percentageChange >= 0 ? "text-green-600" : "text-red-600"
              )}>
                {percentageChange >= 0 ? '↑' : '↓'} {Math.abs(percentageChange).toFixed(1)}% vs last month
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
