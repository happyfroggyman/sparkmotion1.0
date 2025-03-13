
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

interface InventoryItemFormProps {
  onSuccess: () => void;
  onCancel: () => void;
  initialItem?: InventoryItem;
}

export interface InventoryItem {
  id: number;
  name: string;
  category: string;
  price: number;
  quantity: number;
  threshold: number;
}

const categories = ["Apparel", "Equipment", "Accessories", "Nutrition"];

export function InventoryItemForm({ onSuccess, onCancel, initialItem }: InventoryItemFormProps) {
  const [formData, setFormData] = useState<Omit<InventoryItem, 'id'>>({
    name: initialItem?.name || "",
    category: initialItem?.category || "Apparel",
    price: initialItem?.price || 0,
    quantity: initialItem?.quantity || 0,
    threshold: initialItem?.threshold || 10
  });

  const handleChange = (field: string, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate form
    if (!formData.name.trim()) {
      toast.error("Please enter an item name");
      return;
    }

    if (formData.price <= 0) {
      toast.error("Price must be greater than zero");
      return;
    }

    if (formData.quantity < 0) {
      toast.error("Quantity cannot be negative");
      return;
    }

    if (formData.threshold <= 0) {
      toast.error("Threshold must be greater than zero");
      return;
    }

    // Submit form
    onSuccess();
    toast.success(`Item ${initialItem ? 'updated' : 'added'} successfully`);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 gap-4">
        <div className="space-y-2">
          <Label htmlFor="name">Item Name</Label>
          <Input
            id="name"
            value={formData.name}
            onChange={(e) => handleChange("name", e.target.value)}
            placeholder="Enter item name"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="category">Category</Label>
          <Select 
            value={formData.category} 
            onValueChange={(value) => handleChange("category", value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((category) => (
                <SelectItem key={category} value={category}>
                  {category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="price">Price ($)</Label>
          <Input
            id="price"
            type="number"
            min="0.01"
            step="0.01"
            value={formData.price}
            onChange={(e) => handleChange("price", parseFloat(e.target.value))}
            placeholder="0.00"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="quantity">Quantity</Label>
          <Input
            id="quantity"
            type="number"
            min="0"
            value={formData.quantity}
            onChange={(e) => handleChange("quantity", parseInt(e.target.value, 10))}
            placeholder="0"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="threshold">Low Stock Threshold</Label>
          <Input
            id="threshold"
            type="number"
            min="1"
            value={formData.threshold}
            onChange={(e) => handleChange("threshold", parseInt(e.target.value, 10))}
            placeholder="10"
            required
          />
        </div>
      </div>

      <div className="flex justify-end space-x-2 pt-4">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">
          {initialItem ? 'Update' : 'Add'} Item
        </Button>
      </div>
    </form>
  );
}
