import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { CustomReportConfig, ReportColumn, AggregationType, FormatType } from "@/types/CustomReport";
import { Plus, X } from "lucide-react";

interface ColumnsStepProps {
  config: Partial<CustomReportConfig>;
  onUpdate: (updates: Partial<CustomReportConfig>) => void;
}

const dataSourceFields: Record<string, { field: string; label: string; type: string }[]> = {
  students: [
    { field: "first_name", label: "First Name", type: "text" },
    { field: "last_name", label: "Last Name", type: "text" },
    { field: "date_of_birth", label: "Date of Birth", type: "date" },
    { field: "created_at", label: "Registration Date", type: "date" },
  ],
  enrollments: [
    { field: "start_date", label: "Start Date", type: "date" },
    { field: "end_date", label: "End Date", type: "date" },
    { field: "active", label: "Active", type: "boolean" },
    { field: "discount_amount", label: "Discount Amount", type: "number" },
  ],
  payments: [
    { field: "amount", label: "Amount", type: "number" },
    { field: "paid", label: "Paid", type: "boolean" },
    { field: "payment_date", label: "Payment Date", type: "date" },
    { field: "due_date", label: "Due Date", type: "date" },
  ],
  classes: [
    { field: "name", label: "Class Name", type: "text" },
    { field: "price", label: "Price", type: "number" },
    { field: "max_students", label: "Max Students", type: "number" },
    { field: "day_of_week", label: "Day of Week", type: "text" },
  ],
  attendance: [
    { field: "date", label: "Date", type: "date" },
    { field: "present", label: "Present", type: "boolean" },
    { field: "status", label: "Status", type: "text" },
  ],
  inventory_items: [
    { field: "name", label: "Item Name", type: "text" },
    { field: "quantity", label: "Quantity", type: "number" },
    { field: "price", label: "Price", type: "number" },
    { field: "cost_price", label: "Cost Price", type: "number" },
  ],
};

const aggregations: { value: AggregationType; label: string }[] = [
  { value: "none", label: "None" },
  { value: "sum", label: "Sum" },
  { value: "avg", label: "Average" },
  { value: "count", label: "Count" },
  { value: "min", label: "Minimum" },
  { value: "max", label: "Maximum" },
];

const formats: { value: FormatType; label: string }[] = [
  { value: "text", label: "Text" },
  { value: "number", label: "Number" },
  { value: "currency", label: "Currency" },
  { value: "percentage", label: "Percentage" },
  { value: "date", label: "Date" },
];

export function ColumnsStep({ config, onUpdate }: ColumnsStepProps) {
  const [editingColumn, setEditingColumn] = useState<Partial<ReportColumn>>({
    table: "",
    field: "",
    aggregation: "none",
    format: "text",
  });

  const columns = config.columns || [];
  const dataSources = config.data_sources || [];

  const addColumn = () => {
    if (editingColumn.table && editingColumn.field) {
      onUpdate({
        columns: [...columns, editingColumn as ReportColumn],
      });
      setEditingColumn({
        table: "",
        field: "",
        aggregation: "none",
        format: "text",
      });
    }
  };

  const removeColumn = (index: number) => {
    onUpdate({
      columns: columns.filter((_, i) => i !== index),
    });
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <h3 className="font-medium">Add Columns</h3>
        
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Data Source</Label>
            <Select
              value={editingColumn.table || ""}
              onValueChange={(value) => setEditingColumn({ ...editingColumn, table: value, field: "" })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select source" />
              </SelectTrigger>
              <SelectContent>
                {dataSources.map((source) => (
                  <SelectItem key={source} value={source}>
                    {source.charAt(0).toUpperCase() + source.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Field</Label>
            <Select
              value={editingColumn.field || ""}
              onValueChange={(value) => setEditingColumn({ ...editingColumn, field: value })}
              disabled={!editingColumn.table}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select field" />
              </SelectTrigger>
              <SelectContent>
                {editingColumn.table &&
                  dataSourceFields[editingColumn.table]?.map((field) => (
                    <SelectItem key={field.field} value={field.field}>
                      {field.label}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Aggregation</Label>
            <Select
              value={editingColumn.aggregation || "none"}
              onValueChange={(value) => setEditingColumn({ ...editingColumn, aggregation: value as AggregationType })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {aggregations.map((agg) => (
                  <SelectItem key={agg.value} value={agg.value}>
                    {agg.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Format</Label>
            <Select
              value={editingColumn.format || "text"}
              onValueChange={(value) => setEditingColumn({ ...editingColumn, format: value as FormatType })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {formats.map((fmt) => (
                  <SelectItem key={fmt.value} value={fmt.value}>
                    {fmt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label>Column Alias (Optional)</Label>
          <Input
            placeholder="Custom column name"
            value={editingColumn.alias || ""}
            onChange={(e) => setEditingColumn({ ...editingColumn, alias: e.target.value })}
          />
        </div>

        <Button onClick={addColumn} disabled={!editingColumn.table || !editingColumn.field}>
          <Plus className="h-4 w-4 mr-2" />
          Add Column
        </Button>
      </div>

      {columns.length > 0 && (
        <div className="space-y-2">
          <h3 className="font-medium">Selected Columns</h3>
          <div className="space-y-2">
            {columns.map((column, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-3 border rounded-lg"
              >
                <div className="flex-1">
                  <div className="font-medium">
                    {column.alias || column.field}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {column.table}.{column.field}
                    {column.aggregation !== "none" && ` (${column.aggregation})`}
                    {" • "}
                    {column.format}
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeColumn(index)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
