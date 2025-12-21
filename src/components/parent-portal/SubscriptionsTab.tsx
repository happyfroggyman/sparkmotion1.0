import React, { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { CreditCard, Calendar, AlertCircle, XCircle, Clock, RefreshCw, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { SubscriptionStatusCard } from "./SubscriptionStatusCard";

interface Subscription {
  id: string;
  class_name: string;
  student_name: string;
  payment_plan: string;
  payment_status: string;
  stripe_subscription_id: string | null;
  start_date: string;
  end_date: string | null;
  current_period_start: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  will_renew: boolean;
}

export function SubscriptionsTab() {
  const { toast } = useToast();
  const { user, profile } = useAuth();
  const queryClient = useQueryClient();
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  // Fetch active subscriptions for this parent's children
  const { data: subscriptions = [], isLoading, error } = useQuery({
    queryKey: ['parentSubscriptions', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      // Get students for this parent
      const { data: students, error: studentsError } = await supabase
        .from('students')
        .select('id')
        .eq('parent_id', user.id);

      if (studentsError) throw studentsError;
      if (!students || students.length === 0) return [];

      const studentIds = students.map(s => s.id);

      // Get enrollments with subscriptions including period info
      const { data: enrollments, error: enrollmentsError } = await supabase
        .from('enrollments')
        .select(`
          id,
          payment_plan,
          payment_status,
          stripe_subscription_id,
          start_date,
          end_date,
          current_period_start,
          current_period_end,
          cancel_at_period_end,
          will_renew,
          classes(name),
          students(first_name, last_name)
        `)
        .in('student_id', studentIds)
        .eq('active', true)
        .not('stripe_subscription_id', 'is', null);

      if (enrollmentsError) throw enrollmentsError;

      return (enrollments || []).map((e: any) => ({
        id: e.id,
        class_name: e.classes?.name || 'Unknown Class',
        student_name: `${e.students?.first_name || ''} ${e.students?.last_name || ''}`.trim(),
        payment_plan: e.payment_plan || 'monthly',
        payment_status: e.payment_status || 'active',
        stripe_subscription_id: e.stripe_subscription_id,
        start_date: e.start_date,
        end_date: e.end_date,
        current_period_start: e.current_period_start,
        current_period_end: e.current_period_end,
        cancel_at_period_end: e.cancel_at_period_end || false,
        will_renew: e.will_renew !== false,
      }));
    },
    enabled: !!user?.id,
  });

  const handleCancelSubscription = async (enrollmentId: string) => {
    setCancellingId(enrollmentId);
    
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const sessionToken = sessionData.session?.access_token;

      if (!sessionToken) {
        throw new Error('Not authenticated');
      }

      const { data, error } = await supabase.functions.invoke('cancel-class-subscription', {
        body: { enrollment_id: enrollmentId },
        headers: { Authorization: `Bearer ${sessionToken}` },
      });

      if (error) throw new Error(error.message);

      toast({
        title: "Subscription Cancelled",
        description: "Your subscription has been successfully cancelled.",
      });

      // Refresh subscriptions list
      queryClient.invalidateQueries({ queryKey: ['parentSubscriptions'] });
      queryClient.invalidateQueries({ queryKey: ['enrollments'] });

    } catch (error: any) {
      console.error("Cancel subscription error:", error);
      toast({
        title: "Cancellation Failed",
        description: error.message || "Failed to cancel subscription. Please try again.",
        variant: "destructive",
      });
    } finally {
      setCancellingId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-green-100 text-green-800">Active</Badge>;
      case 'payment_failed':
        return <Badge className="bg-red-100 text-red-800">Payment Failed</Badge>;
      case 'cancelled':
        return <Badge className="bg-gray-100 text-gray-800">Cancelled</Badge>;
      case 'pending':
        return <Badge className="bg-yellow-100 text-yellow-800">Pending</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getPlanLabel = (plan: string) => {
    switch (plan) {
      case 'monthly':
        return 'Monthly';
      case 'bi-monthly':
        return 'Every 2 Months';
      case '6-months':
        return '6-Month Plan';
      case 'yearly':
        return 'Annual Plan';
      default:
        return plan;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Active Subscriptions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-center py-4 text-muted-foreground">Loading subscriptions...</p>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Active Subscriptions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Failed to load subscriptions. Please try again later.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CreditCard className="h-5 w-5" />
          Active Subscriptions
        </CardTitle>
        <CardDescription>
          Manage your recurring class payments
        </CardDescription>
      </CardHeader>
      <CardContent>
        {subscriptions.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <CreditCard className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No active subscriptions</p>
            <p className="text-sm mt-2">
              When you enroll in classes with monthly payment plans, they'll appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {subscriptions.map((sub) => (
              <div
                key={sub.id}
                className="flex flex-col p-4 border rounded-lg gap-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="font-medium">{sub.class_name}</p>
                    <p className="text-sm text-muted-foreground">{sub.student_name}</p>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="h-4 w-4" />
                      <span>Started {formatDate(sub.start_date)}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      {getStatusBadge(sub.payment_status)}
                      <Badge variant="outline">{getPlanLabel(sub.payment_plan)}</Badge>
                    </div>
                  </div>
                
                  {sub.payment_status === 'active' && sub.stripe_subscription_id && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          disabled={cancellingId === sub.id}
                        >
                          <XCircle className="h-4 w-4 mr-2" />
                          {cancellingId === sub.id ? "Cancelling..." : "Cancel"}
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Cancel Subscription?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to cancel the subscription for{" "}
                            <strong>{sub.student_name}</strong> in{" "}
                            <strong>{sub.class_name}</strong>?
                            <br /><br />
                            This will end the recurring payments and the enrollment will be marked as dropped.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Keep Subscription</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleCancelSubscription(sub.id)}
                            className="bg-red-600 hover:bg-red-700"
                          >
                            Yes, Cancel Subscription
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </div>

                {/* Subscription Period Status */}
                <SubscriptionStatusCard
                  currentPeriodStart={sub.current_period_start}
                  currentPeriodEnd={sub.current_period_end}
                  cancelAtPeriodEnd={sub.cancel_at_period_end}
                  willRenew={sub.will_renew}
                  startDate={sub.start_date}
                  endDate={sub.end_date}
                  paymentPlan={sub.payment_plan}
                  showProgress={true}
                />
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
