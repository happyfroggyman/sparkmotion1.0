import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Clock, RefreshCw, AlertTriangle, Calendar, CreditCard } from "lucide-react";
import { useSubscriptionPeriod } from "@/hooks/useSubscriptionPeriod";
import { cn } from "@/lib/utils";

interface SubscriptionInfoProps {
  enrollment: {
    id: string;
    payment_plan?: string | null;
    payment_status?: string | null;
    stripe_subscription_id?: string | null;
    start_date?: string;
    end_date?: string | null;
    current_period_start?: string | null;
    current_period_end?: string | null;
    cancel_at_period_end?: boolean;
    will_renew?: boolean;
  };
  className?: string;
}

export function SubscriptionInfo({ enrollment, className }: SubscriptionInfoProps) {
  const periodInfo = useSubscriptionPeriod({
    currentPeriodStart: enrollment.current_period_start,
    currentPeriodEnd: enrollment.current_period_end,
    cancelAtPeriodEnd: enrollment.cancel_at_period_end,
    willRenew: enrollment.will_renew,
    startDate: enrollment.start_date,
    endDate: enrollment.end_date,
    paymentPlan: enrollment.payment_plan,
  });

  const getPlanLabel = (plan: string | null | undefined) => {
    switch (plan) {
      case 'monthly':
        return 'Monthly';
      case 'bi-monthly':
        return 'Every 2 Months';
      case '6-months':
        return '6-Month Plan';
      case 'yearly':
        return 'Annual Plan';
      case 'one-time':
        return 'One-Time Payment';
      default:
        return plan || 'Unknown';
    }
  };

  const getStatusBadge = (status: string | null | undefined) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-green-100 text-green-800 border-green-200">Active</Badge>;
      case 'payment_failed':
        return <Badge variant="destructive">Payment Failed</Badge>;
      case 'cancelled':
        return <Badge variant="secondary">Cancelled</Badge>;
      case 'pending':
        return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">Pending</Badge>;
      default:
        return <Badge variant="outline">{status || 'Unknown'}</Badge>;
    }
  };

  const formatDate = (date: Date | null) => {
    if (!date) return '';
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const hasSubscription = !!enrollment.stripe_subscription_id;
  const hasValidPeriod = periodInfo.daysRemaining !== null;

  return (
    <div className={cn("space-y-3 p-3 rounded-lg bg-muted/30 border", className)}>
      {/* Header with plan and status */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <CreditCard className="h-4 w-4 text-muted-foreground" />
          <span className="font-medium text-sm">{getPlanLabel(enrollment.payment_plan)}</span>
        </div>
        <div className="flex items-center gap-2">
          {getStatusBadge(enrollment.payment_status)}
          {hasSubscription && (
            <Badge variant="outline" className="text-xs">
              Stripe Subscription
            </Badge>
          )}
        </div>
      </div>

      {/* Period Information */}
      {hasValidPeriod && (
        <>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span className={cn(
                "text-sm",
                periodInfo.isExpiringSoon && "text-amber-600 font-medium"
              )}>
                {periodInfo.formattedTimeRemaining} remaining
              </span>
            </div>
            {periodInfo.willRenew ? (
              <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">
                <RefreshCw className="h-3 w-3 mr-1" />
                Auto-renews
              </Badge>
            ) : enrollment.cancel_at_period_end ? (
              <Badge variant="outline" className="text-xs bg-amber-50 text-amber-700 border-amber-200">
                <AlertTriangle className="h-3 w-3 mr-1" />
                Cancelling
              </Badge>
            ) : hasSubscription ? null : (
              <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                One-time
              </Badge>
            )}
          </div>

          {/* Progress Bar */}
          {periodInfo.totalDays && periodInfo.totalDays > 0 && (
            <div className="space-y-1">
              <Progress 
                value={periodInfo.percentComplete} 
                className="h-1.5"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{Math.round(periodInfo.percentComplete)}% through period</span>
                <span>{periodInfo.daysRemaining} days left</span>
              </div>
            </div>
          )}

          {/* Period End Date */}
          {periodInfo.periodEndDate && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Calendar className="h-3 w-3" />
              <span>
                {periodInfo.willRenew ? 'Renews' : 'Ends'}: {formatDate(periodInfo.periodEndDate)}
              </span>
            </div>
          )}
        </>
      )}

      {/* Expiring Soon Warning */}
      {periodInfo.isExpiringSoon && (
        <div className={cn(
          "flex items-center gap-2 text-xs p-2 rounded",
          periodInfo.willRenew 
            ? "bg-blue-50 text-blue-700" 
            : "bg-amber-50 text-amber-700"
        )}>
          <AlertTriangle className="h-3 w-3" />
          <span>
            {periodInfo.willRenew 
              ? 'Subscription renewing soon' 
              : 'Enrollment ending soon - action may be required'}
          </span>
        </div>
      )}
    </div>
  );
}
