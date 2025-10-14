import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { CustomReportConfig, ReportFilter, FilterOperator, LogicalOperator } from "@/types/CustomReport";
import { Plus, X } from "lucide-react";

interface FiltersStepProps {
  config: Partial<CustomReportConfig>;
  onUpdate: (updates: Partial<CustomReportConfig>) => void;
}

const operators: { value: FilterOperator; label: string }[] = [
  { value: "equals", label: "Equals" },
  { value: "not_equals", label: "Not Equals" },
  { value: "greater_than", label: "Greater Than" },
  { value: "less_than", label: "Less Than" },
  { value: "between", label: "Between" },
  { value: "in", label: "In" },
  { value: "like", label: "Contains" },
  { value: "is_null", label: "Is Null" },
  { value: "is_not_null", label: "Is Not Null" },
];

const logicalOperators: { value: LogicalOperator; label: string }[] = [
  { value: "AND", label: "AND" },
  { value: "OR", label: "OR" },
];

export function FiltersStep({ config, onUpdate }: FiltersStepProps) {
  const [editingFilter, setEditingFilter] = useState<Partial<ReportFilter>>({
    table: "",
    field: "",
    operator: "equals",
    value: "",
    logicalOperator: "AND",
  });

  const filters = config.filters || [];
  const dataSources = config.data_sources || [];

  const addFilter = () => {
    if (editingFilter.table && editingFilter.field && editingFilter.operator) {
      onUpdate({
        filters: [...filters, editingFilter as ReportFilter],
      });
      setEditingFilter({
        table: "",
        field: "",
        operator: "equals",
        value: "",
        logicalOperator: "AND",
      });
    }
  };

  const removeFilter = (index: number) => {
    onUpdate({
      filters: filters.filter((_, i) => i !== index),
    });
  };

  const needsValue = (operator: FilterOperator) => {
    return !["is_null", "is_not_null"].includes(operator);
  };

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Add filters to narrow down your report data. Filters are optional.
      </p>

      <div className="space-y-4">
        <h3 className="font-medium">Add Filter</h3>
        
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Data Source</Label>
            <Select
              value={editingFilter.table || ""}
              onValueChange={(value) => setEditingFilter({ ...editingFilter, table: value, field: "" })}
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
            <Input
              placeholder="Field name"
              value={editingFilter.field || ""}
              onChange={(e) => setEditingFilter({ ...editingFilter, field: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label>Operator</Label>
            <Select
              value={editingFilter.operator || "equals"}
              onValueChange={(value) => setEditingFilter({ ...editingFilter, operator: value as FilterOperator })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {operators.map((op) => (
                  <SelectItem key={op.value} value={op.value}>
                    {op.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {needsValue(editingFilter.operator as FilterOperator) && (
            <div className="space-y-2">
              <Label>Value</Label>
              <Input
                placeholder="Filter value"
                value={editingFilter.value || ""}
                onChange={(e) => setEditingFilter({ ...editingFilter, value: e.target.value })}
              />
            </div>
          )}

          {filters.length > 0 && (
            <div className="space-y-2">
              <Label>Logical Operator</Label>
              <Select
                value={editingFilter.logicalOperator || "AND"}
                onValueChange={(value) => setEditingFilter({ ...editingFilter, logicalOperator: value as LogicalOperator })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {logicalOperators.map((op) => (
                    <SelectItem key={op.value} value={op.value}>
                      {op.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        <Button 
          onClick={addFilter} 
          disabled={!editingFilter.table || !editingFilter.field || !editingFilter.operator}
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Filter
        </Button>
      </div>

      {filters.length > 0 && (
        <div className="space-y-2">
          <h3 className="font-medium">Active Filters</h3>
          <div className="space-y-2">
            {filters.map((filter, index) => (
              <div key={index} className="space-y-2">
                {index > 0 && (
                  <div className="text-sm font-medium text-muted-foreground pl-3">
                    {filter.logicalOperator}
                  </div>
                )}
                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex-1">
                    <div className="font-medium">
                      {filter.table}.{filter.field}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {filter.operator}
                      {needsValue(filter.operator) && ` "${filter.value}"`}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => removeFilter(index)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
