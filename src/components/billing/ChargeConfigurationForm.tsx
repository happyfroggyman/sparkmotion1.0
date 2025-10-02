import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface Student {
  id: string;
  first_name: string;
  last_name: string;
  balance: number;
}

interface ChargeConfigurationFormProps {
  amount: number;
  description: string;
  dueDate: Date | undefined;
  selectedStudents: Student[];
  onAmountChange: (amount: number) => void;
  onDescriptionChange: (description: string) => void;
  onDueDateChange: (date: Date | undefined) => void;
  onSubmit: () => void;
}

export const ChargeConfigurationForm = ({
  amount,
  description,
  dueDate,
  selectedStudents,
  onAmountChange,
  onDescriptionChange,
  onDueDateChange,
  onSubmit,
}: ChargeConfigurationFormProps) => {
  const totalAmount = amount * selectedStudents.length;

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="amount">Amount per Student ($)</Label>
        <Input
          id="amount"
          type="number"
          step="0.01"
          min="0"
          placeholder="0.00"
          value={amount || ""}
          onChange={(e) => onAmountChange(parseFloat(e.target.value) || 0)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description / Note</Label>
        <Textarea
          id="description"
          placeholder="e.g., Team leotard cost, Competition fee, etc."
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          rows={3}
        />
      </div>

      <div className="space-y-2">
        <Label>Due Date (Optional)</Label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                "w-full justify-start text-left font-normal",
                !dueDate && "text-muted-foreground"
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {dueDate ? format(dueDate, "PPP") : "Select due date"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={dueDate}
              onSelect={onDueDateChange}
              initialFocus
              className="pointer-events-auto"
            />
          </PopoverContent>
        </Popover>
      </div>

      <div className="space-y-4 pt-4 border-t">
        <h4 className="font-semibold">Preview Summary</h4>
        
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Students Selected:</span>
            <span className="font-medium">{selectedStudents.length}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Amount per Student:</span>
            <span className="font-medium">${amount.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-base font-semibold pt-2 border-t">
            <span>Total Charges:</span>
            <span>${totalAmount.toFixed(2)}</span>
          </div>
        </div>

        {selectedStudents.length > 0 && amount > 0 && (
          <div className="pt-2">
            <p className="text-xs text-muted-foreground mb-2">
              New balances after charge:
            </p>
            <div className="space-y-1 max-h-32 overflow-y-auto text-xs">
              {selectedStudents.slice(0, 5).map((student) => (
                <div key={student.id} className="flex justify-between">
                  <span>{student.first_name} {student.last_name}</span>
                  <span className="text-destructive">
                    ${(student.balance - amount).toFixed(2)}
                  </span>
                </div>
              ))}
              {selectedStudents.length > 5 && (
                <p className="text-muted-foreground">
                  ...and {selectedStudents.length - 5} more
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      <Button
        onClick={onSubmit}
        disabled={selectedStudents.length === 0 || amount <= 0 || !description.trim()}
        className="w-full"
        size="lg"
      >
        Create Mass Charge
      </Button>
    </div>
  );
};
