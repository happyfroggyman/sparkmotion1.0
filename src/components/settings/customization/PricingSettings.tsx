
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Trash2, Save } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

interface PricingOption {
  id: string;
  name: string;
  description: string;
  price: number;
  frequency: "one-time" | "weekly" | "monthly" | "quarterly" | "annual";
  classesPerWeek?: number;
  hasDiscount: boolean;
  discountAmount?: number;
  discountType?: "percentage" | "fixed";
  isActive: boolean;
}

interface PricingSettingsProps {
  pricingOptions: PricingOption[];
  isLoading: boolean;
  onSave: (pricingOptions: PricingOption[]) => void;
}

export function PricingSettings({
  pricingOptions: initialPricingOptions,
  isLoading,
  onSave,
}: PricingSettingsProps) {
  const [pricingOptions, setPricingOptions] = useState<PricingOption[]>(initialPricingOptions);
  const [editingOption, setEditingOption] = useState<PricingOption | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  // Generate a unique ID for new pricing options
  const generateId = () => `price_${Date.now()}`;

  // Handle adding a new pricing option
  const handleAddOption = () => {
    setIsEditing(true);
    setEditingOption({
      id: generateId(),
      name: "",
      description: "",
      price: 0,
      frequency: "monthly",
      classesPerWeek: 1,
      hasDiscount: false,
      isActive: true,
    });
  };

  // Handle editing an existing pricing option
  const handleEditOption = (option: PricingOption) => {
    setIsEditing(true);
    setEditingOption({ ...option });
  };

  // Handle removing a pricing option
  const handleRemoveOption = (id: string) => {
    const updatedOptions = pricingOptions.filter((option) => option.id !== id);
    setPricingOptions(updatedOptions);
    onSave(updatedOptions);
  };

  // Handle saving the pricing option being edited
  const handleSaveOption = () => {
    if (!editingOption) return;

    const updatedOptions = editingOption.id
      ? pricingOptions.map((o) => (o.id === editingOption.id ? editingOption : o))
      : [...pricingOptions, editingOption];

    setPricingOptions(updatedOptions);
    onSave(updatedOptions);
    setIsEditing(false);
    setEditingOption(null);
  };

  // Handle input changes in the form
  const handleInputChange = (field: keyof PricingOption, value: string | number | boolean) => {
    if (!editingOption) return;
    setEditingOption({ ...editingOption, [field]: value });
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h4 className="text-sm font-medium">Pricing Options</h4>
        <Button onClick={handleAddOption} disabled={isEditing} className="flex items-center gap-1">
          <Plus className="h-4 w-4" />
          Add Pricing Option
        </Button>
      </div>

      {isEditing ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {editingOption?.id ? "Edit Pricing Option" : "Add Pricing Option"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label htmlFor="name" className="text-sm font-medium">Name</label>
                <Input
                  id="name"
                  value={editingOption?.name || ""}
                  onChange={(e) => handleInputChange("name", e.target.value)}
                  placeholder="Basic Membership"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="frequency" className="text-sm font-medium">Billing Frequency</label>
                <Select
                  value={editingOption?.frequency}
                  onValueChange={(value) => handleInputChange("frequency", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select frequency" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="one-time">One-time Payment</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="quarterly">Quarterly</SelectItem>
                    <SelectItem value="annual">Annual</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="description" className="text-sm font-medium">Description</label>
              <Textarea
                id="description"
                value={editingOption?.description || ""}
                onChange={(e) => handleInputChange("description", e.target.value)}
                placeholder="Basic membership includes..."
                rows={2}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label htmlFor="price" className="text-sm font-medium">Price ($)</label>
                <Input
                  id="price"
                  type="number"
                  value={editingOption?.price || ""}
                  onChange={(e) => handleInputChange("price", parseFloat(e.target.value))}
                  min={0}
                  step="0.01"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="classesPerWeek" className="text-sm font-medium">Classes Per Week</label>
                <Input
                  id="classesPerWeek"
                  type="number"
                  value={editingOption?.classesPerWeek || ""}
                  onChange={(e) => handleInputChange("classesPerWeek", parseInt(e.target.value))}
                  min={1}
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <Switch
                  id="hasDiscount"
                  checked={editingOption?.hasDiscount || false}
                  onCheckedChange={(checked) => handleInputChange("hasDiscount", checked)}
                />
                <Label htmlFor="hasDiscount">Enable Discount</Label>
              </div>

              {editingOption?.hasDiscount && (
                <div className="grid grid-cols-2 gap-4 pl-6">
                  <div className="space-y-2">
                    <label htmlFor="discountAmount" className="text-sm font-medium">Discount Amount</label>
                    <Input
                      id="discountAmount"
                      type="number"
                      value={editingOption?.discountAmount || ""}
                      onChange={(e) => handleInputChange("discountAmount", parseFloat(e.target.value))}
                      min={0}
                      step="0.01"
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="discountType" className="text-sm font-medium">Discount Type</label>
                    <Select
                      value={editingOption?.discountType || "percentage"}
                      onValueChange={(value) => handleInputChange("discountType", value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="percentage">Percentage (%)</SelectItem>
                        <SelectItem value="fixed">Fixed Amount ($)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="isActive"
                checked={editingOption?.isActive || false}
                onCheckedChange={(checked) => handleInputChange("isActive", checked)}
              />
              <Label htmlFor="isActive">Active</Label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  setIsEditing(false);
                  setEditingOption(null);
                }}
              >
                Cancel
              </Button>
              <Button onClick={handleSaveOption} className="flex items-center gap-1">
                <Save className="h-4 w-4" />
                Save
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Frequency</TableHead>
                <TableHead>Classes/Week</TableHead>
                <TableHead>Discount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[100px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pricingOptions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-6 text-muted-foreground">
                    No pricing options defined. Click "Add Pricing Option" to create one.
                  </TableCell>
                </TableRow>
              ) : (
                pricingOptions.map((option) => (
                  <TableRow key={option.id}>
                    <TableCell className="font-medium">{option.name}</TableCell>
                    <TableCell>${option.price.toFixed(2)}</TableCell>
                    <TableCell className="capitalize">{option.frequency}</TableCell>
                    <TableCell>{option.classesPerWeek || "-"}</TableCell>
                    <TableCell>
                      {option.hasDiscount
                        ? option.discountType === "percentage"
                          ? `${option.discountAmount}%`
                          : `$${option.discountAmount}`
                        : "None"}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`px-2 py-1 rounded-full text-xs ${
                          option.isActive
                            ? "bg-green-100 text-green-800"
                            : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {option.isActive ? "Active" : "Inactive"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditOption(option)}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveOption(option.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
