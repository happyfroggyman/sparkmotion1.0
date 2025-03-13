
import { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

interface StatCardProps {
  title: string;
  value: string;
  icon: ReactNode;
  description?: string;
  trend?: {
    value: string;
    isPositive: boolean;
  };
  className?: string;
  variant?: 'default' | 'colored';
}

export function StatCard({ 
  title, 
  value, 
  icon, 
  description,
  trend, 
  className, 
  variant = 'default' 
}: StatCardProps) {
  const isColored = variant === 'colored';
  
  return (
    <Card className={cn(
      "overflow-hidden",
      isColored && "gym-gradient-bg text-white border-none",
      className
    )}>
      <CardHeader className={cn(
        "flex flex-row items-center justify-between pb-2",
        isColored && "border-white/10"
      )}>
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <div className={cn(
          "p-2 rounded-full",
          isColored ? "bg-white/10" : "bg-muted"
        )}>
          {icon}
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {description && <p className="text-xs text-muted-foreground mt-1">{description}</p>}
      </CardContent>
      {trend && (
        <CardFooter className={cn(
          "pt-0 text-xs", 
          isColored ? "" : (trend.isPositive ? "text-green-600" : "text-red-600"),
          isColored && (trend.isPositive ? "text-white/90" : "text-white/90")
        )}>
          <span>
            {trend.isPositive ? '↑' : '↓'} {trend.value}
          </span>
          <span className="ml-1">vs last month</span>
        </CardFooter>
      )}
    </Card>
  );
}
