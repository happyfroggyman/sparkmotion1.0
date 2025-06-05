
import { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

interface StatCardProps {
  title: string;
  value: string;
  icon: ReactNode;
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
  trend, 
  className, 
  variant = 'default' 
}: StatCardProps) {
  const isColored = variant === 'colored';
  
  return (
    <Card className={cn(
      "overflow-hidden bg-slate-800/50 border-slate-700 backdrop-blur text-white",
      isColored && "bg-gradient-to-r from-purple-500 to-blue-500 border-none",
      className
    )}>
      <CardHeader className={cn(
        "flex flex-row items-center justify-between pb-2",
        isColored && "border-white/10"
      )}>
        <CardTitle className="text-sm font-medium text-slate-300">{title}</CardTitle>
        <div className={cn(
          "p-2 rounded-full",
          isColored ? "bg-white/10" : "bg-slate-700/50"
        )}>
          {icon}
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-white">{value}</div>
      </CardContent>
      {trend && (
        <CardFooter className={cn(
          "pt-0 text-xs", 
          isColored ? "" : (trend.isPositive ? "text-green-400" : "text-red-400"),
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
