import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Clock, RefreshCw, AlertTriangle, Calendar } from "lucide-react";
import { useSubscriptionPeriod } from "@/hooks/useSubscriptionPeriod";
import { cn } from "@/lib/utils";

interface SubscriptionStatusCardProps {
  currentPeriodStart?: string | null;
  currentPeriodEnd?: string | null;
  cancelAtPeriodEnd?: boolean;
  willRenew?: boolean;
  startDate?: string | null;
  endDate?: string | null;
  paymentPlan?: string | null;
  showProgress?: boolean;
  compact?: boolean;
}

export function SubscriptionStatusCard({
  currentPeriodStart,
  currentPeriodEnd,
  cancelAtPeriodEnd = false,
  willRenew = true,
  startDate,
  endDate,
  paymentPlan,
  showProgress = true,
  compact = false,
}: SubscriptionStatusCardProps) {
  const periodInfo = useSubscriptionPeriod({
    currentPeriodStart,
    currentPeriodEnd,
    cancelAtPeriodEnd,
    willRenew,
    startDate,
    endDate,
    paymentPlan,
  });

  // Show status even when no explicit period data - use "Ongoing" for continuous subscriptions
  const hasNoPeriodData = periodInfo.daysRemaining === null;
  
  if (hasNoPeriodData && !paymentPlan) {
    return null;
  }

  const formatDate = (date: Date | null) => {
    if (!date) return '';
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  if (compact) {
    return (
      <div className="flex items-center gap-2 text-sm">
        <Clock className="h-4 w-4 text-muted-foreground" />
        <span className={cn(
          periodInfo.isExpiringSoon && "text-amber-600 font-medium"
        )}>
          {hasNoPeriodData ? 'Ongoing' : `${periodInfo.formattedTimeRemaining} left`}
        </span>
        {periodInfo.willRenew ? (
          <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">
            <RefreshCw className="h-3 w-3 mr-1" />
            Auto-renews
          </Badge>
        ) : hasNoPeriodData ? (
          <Badge variant="outline" className="text-xs">Active</Badge>
        ) : (
          <Badge variant="outline" className="text-xs bg-amber-50 text-amber-700 border-amber-200">
            Ending
          </Badge>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3 p-3 rounded-lg bg-muted/50 border">
      {/* Time Remaining Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-muted-foreground" />
          <span className={cn(
            "font-medium",
            periodInfo.isExpiringSoon && "text-amber-600"
          )}>
            {hasNoPeriodData ? 'Active subscription' : `${periodInfo.formattedTimeRemaining} remaining`}
          </span>
        </div>
        {periodInfo.willRenew ? (
          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
            <RefreshCw className="h-3 w-3 mr-1" />
            Auto-renews
          </Badge>
        ) : hasNoPeriodData ? (
          <Badge variant="outline">Active</Badge>
        ) : (
          <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
            <AlertTriangle className="h-3 w-3 mr-1" />
            Ending soon
          </Badge>
        )}
      </div>

      {/* Progress Bar */}
      {showProgress && periodInfo.totalDays && (
        <div className="space-y-1">
          <Progress 
            value={periodInfo.percentComplete} 
            className="h-2"
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{Math.round(periodInfo.percentComplete)}% complete</span>
            <span>{periodInfo.daysRemaining} days left</span>
          </div>
        </div>
      )}

      {/* Period Dates */}
      {periodInfo.periodEndDate && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Calendar className="h-4 w-4" />
          <span>
            {periodInfo.willRenew ? 'Renews' : 'Ends'} on {formatDate(periodInfo.periodEndDate)}
          </span>
        </div>
      )}

      {/* Expiring Soon Warning */}
      {periodInfo.isExpiringSoon && !periodInfo.willRenew && (
        <div className="flex items-center gap-2 text-sm text-amber-600 bg-amber-50 p-2 rounded">
          <AlertTriangle className="h-4 w-4" />
          <span>This enrollment is ending soon. Contact the gym to renew.</span>
        </div>
      )}
    </div>
  );
}
