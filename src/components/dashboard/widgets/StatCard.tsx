
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string | number;
  trend?: {
    value: string;
    isPositive: boolean;
  };
  variant?: 'default' | 'colored';
  icon?: React.ReactNode;
}

export function StatCard({ 
  title, 
  value, 
  trend, 
  variant = 'default',
  icon 
}: StatCardProps) {
  const isColored = variant === 'colored';
  
  return (
    <Card className={cn(
      "w-full h-full",
      isColored ? "bg-primary text-primary-foreground" : "bg-card"
    )}>
      <CardContent className="p-6">
        <div className="flex flex-col space-y-2">
          <h3 className="font-medium text-sm">{title}</h3>
          <div className="text-2xl font-bold">{value}</div>
          {trend && (
            <p className={cn(
              "text-sm",
              isColored ? "text-primary-foreground/90" : (trend.isPositive ? "text-green-600" : "text-red-600")
            )}>
              {trend.isPositive ? '↑' : '↓'} {trend.value} vs last month
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
