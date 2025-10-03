import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Plus, Play } from "lucide-react";
import { toast } from "sonner";
import { RecurringChargeForm } from "./RecurringChargeForm";
import { RecurringChargesList } from "./RecurringChargesList";

export function RecurringChargesManager() {
  const [showForm, setShowForm] = useState(false);
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const { data: result, error } = await supabase.functions.invoke(
        "create-recurring-charge",
        { body: data }
      );

      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recurring-charges"] });
      toast.success("Recurring charge created successfully");
      setShowForm(false);
    },
    onError: (error: Error) => {
      toast.error(`Failed to create recurring charge: ${error.message}`);
    },
  });

  const processMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke(
        "process-recurring-charges"
      );

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["recurring-charges"] });
      queryClient.invalidateQueries({ queryKey: ["charge-batches"] });
      
      if (data.processed === 0 && data.failed === 0) {
        toast.info("No recurring charges due for processing");
      } else {
        toast.success(
          `Processed ${data.processed} recurring charge(s)${
            data.failed > 0 ? `, ${data.failed} failed` : ""
          }`
        );
      }
    },
    onError: (error: Error) => {
      toast.error(`Failed to process recurring charges: ${error.message}`);
    },
  });

  if (showForm) {
    return (
      <Card className="p-6">
        <div className="mb-6">
          <h3 className="text-lg font-semibold">Create Recurring Charge</h3>
          <p className="text-sm text-muted-foreground">
            Set up automatic charges that will be processed on a recurring schedule
          </p>
        </div>
        <RecurringChargeForm
          onSubmit={(data) => createMutation.mutate(data)}
          onCancel={() => setShowForm(false)}
          isLoading={createMutation.isPending}
        />
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-semibold">Recurring Charges</h3>
          <p className="text-sm text-muted-foreground">
            Manage automated recurring charges for students
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => processMutation.mutate()}
            disabled={processMutation.isPending}
            variant="outline"
          >
            <Play className="h-4 w-4 mr-2" />
            {processMutation.isPending ? "Processing..." : "Process Now"}
          </Button>
          <Button onClick={() => setShowForm(true)}>
            <Plus className="h-4 w-4 mr-2" />
            New Recurring Charge
          </Button>
        </div>
      </div>

      <RecurringChargesList />
    </div>
  );
}
