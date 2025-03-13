
import { useState, useEffect } from "react";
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
import { supabase } from "@/integrations/supabase/client";

interface InventoryItemFormProps {
  onSuccess: (item: InventoryItem) => void;
  onCancel: () => void;
  initialItem?: InventoryItem;
}

export interface Category {
  id: string;
  name: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category_id: string;
  category_name?: string; // For display purposes
  price: number;
  quantity: number;
  threshold: number;
}

export function InventoryItemForm({ onSuccess, onCancel, initialItem }: InventoryItemFormProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<Omit<InventoryItem, 'id' | 'category_name'>>({
    name: initialItem?.name || "",
    category_id: initialItem?.category_id || "",
    price: initialItem?.price || 0,
    quantity: initialItem?.quantity || 0,
    threshold: initialItem?.threshold || 10
  });

  useEffect(() => {
    async function fetchCategories() {
      try {
        const { data, error } = await supabase
          .from('inventory_categories')
          .select('id, name');
        
        if (error) {
          throw error;
        }
        
        setCategories(data || []);
        
        // Set default category if we have categories and no initialItem
        if (data && data.length > 0 && !initialItem) {
          setFormData(prev => ({
            ...prev,
            category_id: data[0].id
          }));
        }
      } catch (error) {
        console.error('Error fetching categories:', error);
        toast.error('Failed to load categories');
      }
    }
    
    fetchCategories();
  }, [initialItem]);

  const handleChange = (field: string, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    // Validate form
    if (!formData.name.trim()) {
      toast.error("Please enter an item name");
      setLoading(false);
      return;
    }

    if (!formData.category_id) {
      toast.error("Please select a category");
      setLoading(false);
      return;
    }

    if (formData.price <= 0) {
      toast.error("Price must be greater than zero");
      setLoading(false);
      return;
    }

    if (formData.quantity < 0) {
      toast.error("Quantity cannot be negative");
      setLoading(false);
      return;
    }

    if (formData.threshold <= 0) {
      toast.error("Threshold must be greater than zero");
      setLoading(false);
      return;
    }

    try {
      let result;
      
      if (initialItem) {
        // Update existing item
        const { data, error } = await supabase
          .from('inventory_items')
          .update(formData)
          .eq('id', initialItem.id)
          .select('*, inventory_categories(name)')
          .single();
          
        if (error) throw error;
        result = {
          ...data,
          category_name: data.inventory_categories.name
        };
      } else {
        // Insert new item
        const { data, error } = await supabase
          .from('inventory_items')
          .insert(formData)
          .select('*, inventory_categories(name)')
          .single();
          
        if (error) throw error;
        result = {
          ...data,
          category_name: data.inventory_categories.name
        };
      }

      // Find category name
      const category = categories.find(c => c.id === result.category_id);
      const finalItem: InventoryItem = {
        ...result,
        category_name: category?.name || 'Unknown'
      };
      
      onSuccess(finalItem);
      toast.success(`Item ${initialItem ? 'updated' : 'added'} successfully`);
    } catch (error) {
      console.error('Error saving inventory item:', error);
      toast.error('Failed to save item');
    } finally {
      setLoading(false);
    }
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
            value={formData.category_id} 
            onValueChange={(value) => handleChange("category_id", value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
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
        <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
          Cancel
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? 'Saving...' : initialItem ? 'Update' : 'Add'} Item
        </Button>
      </div>
    </form>
  );
}
