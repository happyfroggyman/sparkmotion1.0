import { useState } from "react";
import { Card } from "@/components/ui/card";
import { StudentSelectionPanel } from "./StudentSelectionPanel";
import { ChargeConfigurationForm } from "./ChargeConfigurationForm";
import { MassChargeConfirmDialog } from "./MassChargeConfirmDialog";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface Student {
  id: string;
  first_name: string;
  last_name: string;
  parent_name?: string;
  balance: number;
}

export const OneTimeMassCharge = () => {
  const [selectedStudents, setSelectedStudents] = useState<Student[]>([]);
  const [chargeAmount, setChargeAmount] = useState<number>(0);
  const [chargeDescription, setChargeDescription] = useState<string>("");
  const [dueDate, setDueDate] = useState<Date | undefined>(undefined);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleConfirmCharge = async () => {
    if (selectedStudents.length === 0) {
      toast.error("Please select at least one student");
      return;
    }

    if (chargeAmount <= 0) {
      toast.error("Please enter a valid charge amount");
      return;
    }

    if (!chargeDescription.trim()) {
      toast.error("Please enter a charge description");
      return;
    }

    setShowConfirmDialog(true);
  };

  const handleExecuteCharge = async () => {
    setIsProcessing(true);
    try {
      const { data, error } = await supabase.functions.invoke('create-mass-charge', {
        body: {
          student_ids: selectedStudents.map(s => s.id),
          amount: chargeAmount,
          description: chargeDescription,
          due_date: dueDate?.toISOString(),
        },
      });

      if (error) throw error;

      toast.success(
        `Successfully charged ${selectedStudents.length} students for $${chargeAmount.toFixed(2)} each`
      );

      // Reset form
      setSelectedStudents([]);
      setChargeAmount(0);
      setChargeDescription("");
      setDueDate(undefined);
      setShowConfirmDialog(false);
    } catch (error: any) {
      console.error('Error creating mass charge:', error);
      toast.error(error.message || "Failed to create mass charge");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Select Students</h3>
          <StudentSelectionPanel
            selectedStudents={selectedStudents}
            onSelectionChange={setSelectedStudents}
          />
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Charge Configuration</h3>
          <ChargeConfigurationForm
            amount={chargeAmount}
            description={chargeDescription}
            dueDate={dueDate}
            selectedStudents={selectedStudents}
            onAmountChange={setChargeAmount}
            onDescriptionChange={setChargeDescription}
            onDueDateChange={setDueDate}
            onSubmit={handleConfirmCharge}
          />
        </Card>
      </div>

      <MassChargeConfirmDialog
        open={showConfirmDialog}
        onOpenChange={setShowConfirmDialog}
        students={selectedStudents}
        amount={chargeAmount}
        description={chargeDescription}
        dueDate={dueDate}
        onConfirm={handleExecuteCharge}
        isProcessing={isProcessing}
      />
    </>
  );
};
