import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertTriangle, Clock, User, BookOpen, RefreshCw } from "lucide-react";
import { useSubscriptionPeriod } from "@/hooks/useSubscriptionPeriod";

interface ExpiringEnrollment {
  id: string;
  studentName: string;
  className: string;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  willRenew: boolean;
  paymentPlan: string | null;
  startDate: string;
  endDate: string | null;
  stripeSubscriptionId: string | null;
  parentEmail: string | null;
}

function ExpiringItem({ enrollment }: { enrollment: ExpiringEnrollment }) {
  const periodInfo = useSubscriptionPeriod({
    currentPeriodEnd: enrollment.currentPeriodEnd,
    cancelAtPeriodEnd: enrollment.cancelAtPeriodEnd,
    willRenew: enrollment.willRenew,
    startDate: enrollment.startDate,
    endDate: enrollment.endDate,
    paymentPlan: enrollment.paymentPlan,
  });

  if (periodInfo.daysRemaining === null) return null;

  return (
    <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <User className="h-4 w-4 text-muted-foreground" />
          <span className="font-medium text-sm">{enrollment.studentName}</span>
        </div>
        <div className="flex items-center gap-2">
          <BookOpen className="h-3 w-3 text-muted-foreground" />
          <span className="text-xs text-muted-foreground">{enrollment.className}</span>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <div className="text-right">
          <div className={`text-sm font-medium ${periodInfo.isExpiringSoon ? 'text-amber-600' : ''}`}>
            {periodInfo.formattedTimeRemaining}
          </div>
          <div className="text-xs text-muted-foreground">
            {periodInfo.periodEndDate?.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </div>
        </div>
        {periodInfo.willRenew ? (
          <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">
            <RefreshCw className="h-3 w-3" />
          </Badge>
        ) : (
          <Badge variant="outline" className="text-xs bg-amber-50 text-amber-700 border-amber-200">
            <AlertTriangle className="h-3 w-3" />
          </Badge>
        )}
      </div>
    </div>
  );
}

export function ExpiringSubscriptionsWidget() {
  const { profile } = useAuth();

  const { data: expiringEnrollments = [], isLoading } = useQuery({
    queryKey: ['expiringSubscriptions', profile?.gym_id],
    queryFn: async () => {
      if (!profile?.gym_id) return [];

      // Get enrollments expiring within the next 14 days
      const fourteenDaysFromNow = new Date();
      fourteenDaysFromNow.setDate(fourteenDaysFromNow.getDate() + 14);

      const { data: enrollments, error } = await supabase
        .from('enrollments')
        .select(`
          id,
          start_date,
          end_date,
          payment_plan,
          current_period_end,
          cancel_at_period_end,
          will_renew,
          stripe_subscription_id,
          students(first_name, last_name, parent_id),
          classes(name)
        `)
        .eq('gym_id', profile.gym_id)
        .eq('active', true)
        .not('current_period_end', 'is', null)
        .lte('current_period_end', fourteenDaysFromNow.toISOString())
        .order('current_period_end', { ascending: true })
        .limit(10);

      if (error) {
        console.error('Error fetching expiring subscriptions:', error);
        return [];
      }

      // Also get enrollments with end_date approaching
      const { data: endingEnrollments, error: endingError } = await supabase
        .from('enrollments')
        .select(`
          id,
          start_date,
          end_date,
          payment_plan,
          current_period_end,
          cancel_at_period_end,
          will_renew,
          stripe_subscription_id,
          students(first_name, last_name, parent_id),
          classes(name)
        `)
        .eq('gym_id', profile.gym_id)
        .eq('active', true)
        .is('current_period_end', null)
        .not('end_date', 'is', null)
        .lte('end_date', fourteenDaysFromNow.toISOString().split('T')[0])
        .order('end_date', { ascending: true })
        .limit(10);

      if (endingError) {
        console.error('Error fetching ending enrollments:', endingError);
      }

      const allEnrollments = [...(enrollments || []), ...(endingEnrollments || [])];

      // Get parent emails
      const parentIds = [...new Set(allEnrollments.map((e: any) => e.students?.parent_id).filter(Boolean))];
      let parentEmails: Record<string, string> = {};
      
      if (parentIds.length > 0) {
        const { data: parents } = await supabase
          .from('users')
          .select('id, email')
          .in('id', parentIds);
        
        if (parents) {
          parentEmails = Object.fromEntries(parents.map(p => [p.id, p.email]));
        }
      }

      return allEnrollments.map((e: any) => ({
        id: e.id,
        studentName: `${e.students?.first_name || ''} ${e.students?.last_name || ''}`.trim(),
        className: e.classes?.name || 'Unknown Class',
        currentPeriodEnd: e.current_period_end,
        cancelAtPeriodEnd: e.cancel_at_period_end || false,
        willRenew: e.will_renew !== false,
        paymentPlan: e.payment_plan,
        startDate: e.start_date,
        endDate: e.end_date,
        stripeSubscriptionId: e.stripe_subscription_id,
        parentEmail: parentEmails[e.students?.parent_id] || null,
      }));
    },
    enabled: !!profile?.gym_id,
    refetchInterval: 60000, // Refetch every minute
  });

  const expiringCount = expiringEnrollments.filter(e => {
    const end = e.currentPeriodEnd ? new Date(e.currentPeriodEnd) : e.endDate ? new Date(e.endDate) : null;
    if (!end) return false;
    const daysLeft = Math.ceil((end.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    return daysLeft <= 7;
  }).length;

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Expiring Subscriptions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <Clock className="h-5 w-5" />
            Expiring Subscriptions
          </CardTitle>
          {expiringCount > 0 && (
            <Badge variant="destructive" className="text-xs">
              {expiringCount} urgent
            </Badge>
          )}
        </div>
        <CardDescription>
          Subscriptions expiring within 14 days
        </CardDescription>
      </CardHeader>
      <CardContent>
        {expiringEnrollments.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground">
            <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No subscriptions expiring soon</p>
          </div>
        ) : (
          <ScrollArea className="h-[280px]">
            <div className="space-y-2 pr-4">
              {expiringEnrollments.map((enrollment) => (
                <ExpiringItem key={enrollment.id} enrollment={enrollment} />
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
