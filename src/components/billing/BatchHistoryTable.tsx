import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Eye, Repeat } from "lucide-react";
import { format } from "date-fns";
import { useState } from "react";
import { BatchDetailsDialog } from "./BatchDetailsDialog";
import { Badge } from "@/components/ui/badge";

interface ChargeBatch {
  id: string;
  batch_name: string;
  charge_description: string;
  charge_amount: number;
  student_count: number;
  total_amount: number;
  created_at: string;
  status: string;
  created_by: string;
  student_ids: string[];
  charge_type: string;
  recurring_charge_id: string | null;
  users?: {
    first_name: string;
    last_name: string;
  };
}

export const BatchHistoryTable = () => {
  const [selectedBatch, setSelectedBatch] = useState<ChargeBatch | null>(null);

  const { data: batches, isLoading } = useQuery({
    queryKey: ["charge-batches"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data: userData } = await supabase
        .from("users")
        .select("gym_id")
        .eq("id", user.id)
        .single();

      if (!userData?.gym_id) throw new Error("No gym found");

      const { data, error } = await supabase
        .from("charge_batches")
        .select(`
          id,
          batch_name,
          charge_description,
          charge_amount,
          student_count,
          total_amount,
          created_at,
          status,
          created_by,
          student_ids,
          charge_type,
          recurring_charge_id,
          users:created_by (
            first_name,
            last_name
          )
        `)
        .eq("gym_id", userData.gym_id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as ChargeBatch[];
    },
  });

  if (isLoading) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        Loading batch history...
      </div>
    );
  }

  if (!batches || batches.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p className="text-lg font-medium">No batch charges yet</p>
        <p className="text-sm">Create your first mass charge to see it here</p>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Batch Name</TableHead>
              <TableHead>Description</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="text-right">Students</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead>Created By</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {batches.map((batch) => (
              <TableRow key={batch.id}>
                <TableCell className="font-medium">
                  <div className="flex items-center gap-2">
                    {batch.batch_name}
                    {batch.charge_type === 'recurring' && (
                      <Badge variant="outline" className="gap-1">
                        <Repeat className="h-3 w-3" />
                        Recurring
                      </Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell>{batch.charge_description}</TableCell>
                <TableCell className="text-right">
                  ${batch.charge_amount.toFixed(2)}
                </TableCell>
                <TableCell className="text-right">{batch.student_count}</TableCell>
                <TableCell className="text-right font-semibold">
                  ${batch.total_amount.toFixed(2)}
                </TableCell>
                <TableCell>
                  {batch.users?.first_name} {batch.users?.last_name}
                </TableCell>
                <TableCell>
                  {format(new Date(batch.created_at), "MMM d, yyyy")}
                </TableCell>
                <TableCell>
                  <Badge variant="secondary">{batch.status}</Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedBatch(batch)}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {selectedBatch && (
        <BatchDetailsDialog
          batch={selectedBatch}
          open={!!selectedBatch}
          onOpenChange={(open) => !open && setSelectedBatch(null)}
        />
      )}
    </>
  );
};
