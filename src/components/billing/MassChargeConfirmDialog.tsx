import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { format } from "date-fns";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2 } from "lucide-react";

interface Student {
  id: string;
  first_name: string;
  last_name: string;
  balance: number;
}

interface MassChargeConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  students: Student[];
  amount: number;
  description: string;
  dueDate: Date | undefined;
  onConfirm: () => void;
  isProcessing: boolean;
}

export const MassChargeConfirmDialog = ({
  open,
  onOpenChange,
  students,
  amount,
  description,
  dueDate,
  onConfirm,
  isProcessing,
}: MassChargeConfirmDialogProps) => {
  const totalAmount = amount * students.length;

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle>Confirm Mass Charge</AlertDialogTitle>
          <AlertDialogDescription>
            You are about to charge {students.length} student accounts. This action will:
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-4 py-4">
          <div className="rounded-lg border p-4 space-y-3">
            <div className="flex justify-between">
              <span className="font-medium">Description:</span>
              <span>{description}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-medium">Amount per Student:</span>
              <span className="text-lg font-semibold">${amount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-medium">Total Students:</span>
              <span>{students.length}</span>
            </div>
            <div className="flex justify-between text-lg font-bold border-t pt-2">
              <span>Total Amount:</span>
              <span className="text-primary">${totalAmount.toFixed(2)}</span>
            </div>
            {dueDate && (
              <div className="flex justify-between">
                <span className="font-medium">Due Date:</span>
                <span>{format(dueDate, "PPP")}</span>
              </div>
            )}
          </div>

          <div>
            <h4 className="font-medium mb-2">Students to be charged:</h4>
            <ScrollArea className="h-[200px] rounded-md border p-4">
              <div className="space-y-2">
                {students.map((student) => (
                  <div key={student.id} className="flex justify-between text-sm">
                    <span>
                      {student.first_name} {student.last_name}
                    </span>
                    <div className="flex gap-4">
                      <span className="text-muted-foreground">
                        Current: ${student.balance.toFixed(2)}
                      </span>
                      <span className="text-destructive font-medium">
                        → ${(student.balance - amount).toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>

          <div className="rounded-md bg-yellow-50 dark:bg-yellow-950/20 p-4 text-sm">
            <p className="font-medium mb-1">⚠️ Important:</p>
            <ul className="list-disc list-inside space-y-1 text-muted-foreground">
              <li>This will add ${totalAmount.toFixed(2)} in total charges</li>
              <li>Parent account balances will be updated immediately</li>
              <li>Parents will see these charges in their portal</li>
              <li>Individual payment records will be created for each student</li>
            </ul>
          </div>
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isProcessing}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault();
              onConfirm();
            }}
            disabled={isProcessing}
            className="bg-primary"
          >
            {isProcessing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isProcessing ? "Processing..." : "Confirm Charge"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
