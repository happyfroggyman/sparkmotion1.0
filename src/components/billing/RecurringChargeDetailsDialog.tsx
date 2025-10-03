import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format } from "date-fns";
import { Users, Calendar, DollarSign, Repeat } from "lucide-react";

interface RecurringCharge {
  id: string;
  charge_name: string;
  description: string | null;
  amount: number;
  frequency: string;
  custom_interval_days: number | null;
  student_ids: string[];
  start_date: string;
  end_date: string | null;
  next_charge_date: string;
  last_charged_date: string | null;
  is_active: boolean;
  created_at: string;
}

interface RecurringChargeDetailsDialogProps {
  charge: RecurringCharge | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RecurringChargeDetailsDialog({
  charge,
  open,
  onOpenChange,
}: RecurringChargeDetailsDialogProps) {
  const { data: students } = useQuery({
    queryKey: ["recurring-charge-students", charge?.id],
    queryFn: async () => {
      if (!charge) return [];

      const { data, error } = await supabase
        .from("students")
        .select("id, first_name, last_name")
        .in("id", charge.student_ids);

      if (error) throw error;
      return data;
    },
    enabled: open && !!charge,
  });

  const { data: chargeBatches } = useQuery({
    queryKey: ["recurring-charge-history", charge?.id],
    queryFn: async () => {
      if (!charge) return [];

      const { data, error } = await supabase
        .from("charge_batches")
        .select("*")
        .eq("recurring_charge_id", charge.id)
        .order("created_at", { ascending: false })
        .limit(10);

      if (error) throw error;
      return data;
    },
    enabled: open && !!charge,
  });

  if (!charge) return null;

  const getFrequencyLabel = (frequency: string, customDays: number | null) => {
    if (frequency === "custom" && customDays) {
      return `Every ${customDays} days`;
    }
    return frequency.charAt(0).toUpperCase() + frequency.slice(1);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>{charge.charge_name}</span>
            <Badge variant={charge.is_active ? "default" : "secondary"}>
              {charge.is_active ? "Active" : "Paused"}
            </Badge>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Amount per Student
                </CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  ${charge.amount.toFixed(2)}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Enrolled Students
                </CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {charge.student_ids.length}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Next Charge Date
                </CardTitle>
                <Calendar className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {format(new Date(charge.next_charge_date), "MMM dd")}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {format(new Date(charge.next_charge_date), "yyyy")}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Frequency
                </CardTitle>
                <Repeat className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {getFrequencyLabel(charge.frequency, charge.custom_interval_days)}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Description */}
          {charge.description && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Description</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{charge.description}</p>
              </CardContent>
            </Card>
          )}

          {/* Date Range */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Schedule</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Start Date:</span>
                <span className="font-medium">
                  {format(new Date(charge.start_date), "MMMM dd, yyyy")}
                </span>
              </div>
              {charge.end_date && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">End Date:</span>
                  <span className="font-medium">
                    {format(new Date(charge.end_date), "MMMM dd, yyyy")}
                  </span>
                </div>
              )}
              {charge.last_charged_date && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Last Charged:</span>
                  <span className="font-medium">
                    {format(new Date(charge.last_charged_date), "MMMM dd, yyyy")}
                  </span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Enrolled Students */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">
                Enrolled Students ({students?.length || 0})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {students && students.length > 0 ? (
                <div className="grid gap-2 max-h-48 overflow-y-auto">
                  {students.map((student) => (
                    <div
                      key={student.id}
                      className="flex items-center justify-between p-2 rounded-lg border bg-card"
                    >
                      <span className="text-sm">
                        {student.first_name} {student.last_name}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Loading students...</p>
              )}
            </CardContent>
          </Card>

          {/* Charge History */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">
                Recent Charge History ({chargeBatches?.length || 0})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {chargeBatches && chargeBatches.length > 0 ? (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {chargeBatches.map((batch) => (
                    <div
                      key={batch.id}
                      className="flex items-center justify-between p-2 rounded-lg border bg-card"
                    >
                      <div>
                        <div className="text-sm font-medium">{batch.batch_name}</div>
                        <div className="text-xs text-muted-foreground">
                          {format(new Date(batch.created_at), "MMM dd, yyyy 'at' h:mm a")}
                        </div>
                      </div>
                      <div className="text-sm font-medium">
                        ${batch.total_amount.toFixed(2)}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No charges have been processed yet
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
}
