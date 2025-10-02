import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { format } from "date-fns";
import { ScrollArea } from "@/components/ui/scroll-area";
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
  student_ids: string[];
}

interface BatchDetailsDialogProps {
  batch: ChargeBatch;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const BatchDetailsDialog = ({
  batch,
  open,
  onOpenChange,
}: BatchDetailsDialogProps) => {
  const { data: payments, isLoading } = useQuery({
    queryKey: ["batch-payments", batch.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payments")
        .select(`
          *,
          students (
            first_name,
            last_name
          )
        `)
        .eq("batch_id", batch.id);

      if (error) throw error;
      return data;
    },
    enabled: open,
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle>{batch.batch_name}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
            <div>
              <p className="text-sm text-muted-foreground">Description</p>
              <p className="font-medium">{batch.charge_description}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Date Created</p>
              <p className="font-medium">
                {format(new Date(batch.created_at), "PPP 'at' p")}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Amount per Student</p>
              <p className="font-medium text-lg">${batch.charge_amount.toFixed(2)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Students</p>
              <p className="font-medium text-lg">{batch.student_count}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Amount</p>
              <p className="font-bold text-xl text-primary">
                ${batch.total_amount.toFixed(2)}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Status</p>
              <Badge variant="secondary" className="mt-1">
                {batch.status}
              </Badge>
            </div>
          </div>

          <div>
            <h4 className="font-semibold mb-2">Payment Details</h4>
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">
                Loading payment details...
              </div>
            ) : (
              <ScrollArea className="h-[300px] rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Due Date</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments?.map((payment: any) => (
                      <TableRow key={payment.id}>
                        <TableCell>
                          {payment.students?.first_name} {payment.students?.last_name}
                        </TableCell>
                        <TableCell>${payment.amount.toFixed(2)}</TableCell>
                        <TableCell>
                          {payment.due_date
                            ? format(new Date(payment.due_date), "MMM d, yyyy")
                            : "N/A"}
                        </TableCell>
                        <TableCell>
                          <Badge variant={payment.paid ? "default" : "secondary"}>
                            {payment.paid ? "Paid" : "Unpaid"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
