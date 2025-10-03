import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreVertical, Pause, Play, Trash2, Eye } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { RecurringChargeDetailsDialog } from "./RecurringChargeDetailsDialog";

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

export function RecurringChargesList() {
  const [selectedCharge, setSelectedCharge] = useState<RecurringCharge | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: recurringCharges, isLoading } = useQuery({
    queryKey: ["recurring-charges"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("recurring_charges")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as RecurringCharge[];
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { data, error } = await supabase.functions.invoke("update-recurring-charge", {
        body: { id, is_active },
      });

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recurring-charges"] });
      toast.success("Recurring charge updated");
    },
    onError: (error: Error) => {
      toast.error(`Failed to update: ${error.message}`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.functions.invoke("delete-recurring-charge", {
        body: { id, hard_delete: false },
      });

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recurring-charges"] });
      toast.success("Recurring charge deleted");
    },
    onError: (error: Error) => {
      toast.error(`Failed to delete: ${error.message}`);
    },
  });

  const getFrequencyLabel = (frequency: string, customDays: number | null) => {
    if (frequency === "custom" && customDays) {
      return `Every ${customDays} days`;
    }
    return frequency.charAt(0).toUpperCase() + frequency.slice(1);
  };

  const handleViewDetails = (charge: RecurringCharge) => {
    setSelectedCharge(charge);
    setDetailsOpen(true);
  };

  if (isLoading) {
    return <div className="text-center py-8">Loading recurring charges...</div>;
  }

  if (!recurringCharges?.length) {
    return (
      <Card className="p-6">
        <div className="text-center text-muted-foreground">
          No recurring charges set up yet
        </div>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Charge Name</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Frequency</TableHead>
              <TableHead>Students</TableHead>
              <TableHead>Next Charge</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {recurringCharges.map((charge) => (
              <TableRow key={charge.id}>
                <TableCell className="font-medium">{charge.charge_name}</TableCell>
                <TableCell>${charge.amount.toFixed(2)}</TableCell>
                <TableCell>
                  {getFrequencyLabel(charge.frequency, charge.custom_interval_days)}
                </TableCell>
                <TableCell>{charge.student_ids.length}</TableCell>
                <TableCell>
                  {format(new Date(charge.next_charge_date), "MMM dd, yyyy")}
                </TableCell>
                <TableCell>
                  <Badge variant={charge.is_active ? "default" : "secondary"}>
                    {charge.is_active ? "Active" : "Paused"}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleViewDetails(charge)}>
                        <Eye className="h-4 w-4 mr-2" />
                        View Details
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() =>
                          toggleActiveMutation.mutate({
                            id: charge.id,
                            is_active: !charge.is_active,
                          })
                        }
                      >
                        {charge.is_active ? (
                          <>
                            <Pause className="h-4 w-4 mr-2" />
                            Pause
                          </>
                        ) : (
                          <>
                            <Play className="h-4 w-4 mr-2" />
                            Resume
                          </>
                        )}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => deleteMutation.mutate(charge.id)}
                        className="text-destructive"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <RecurringChargeDetailsDialog
        charge={selectedCharge}
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
      />
    </>
  );
}
