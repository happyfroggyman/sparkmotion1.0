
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

export interface Supplier {
  id: string;
  name: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category_id: string;
  category_name?: string;
  price: number;
  quantity: number;
  threshold: number;
  cost_price?: number | null;
  supplier_id?: string | null;
  reorder_point?: number | null;
  reorder_quantity?: number | null;
  barcode?: string | null;
  sku?: string | null;
}

export function InventoryItemForm({ onSuccess, onCancel, initialItem }: InventoryItemFormProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<Omit<InventoryItem, 'id' | 'category_name'>>({
    name: initialItem?.name || "",
    category_id: initialItem?.category_id || "",
    price: initialItem?.price || 0,
    quantity: initialItem?.quantity || 0,
    threshold: initialItem?.threshold || 10,
    cost_price: initialItem?.cost_price || null,
    supplier_id: initialItem?.supplier_id || null,
    reorder_point: initialItem?.reorder_point || null,
    reorder_quantity: initialItem?.reorder_quantity || null,
    barcode: initialItem?.barcode || null,
    sku: initialItem?.sku || null,
  });

  useEffect(() => {
    async function fetchData() {
      try {
        // Fetch categories
        const { data: categoriesData, error: categoriesError } = await supabase
          .from('inventory_categories')
          .select('id, name');
        
        if (categoriesError) throw categoriesError;
        setCategories(categoriesData || []);
        
        // Set default category if we have categories and no initialItem
        if (categoriesData && categoriesData.length > 0 && !initialItem) {
          setFormData(prev => ({
            ...prev,
            category_id: categoriesData[0].id
          }));
        }

        // Fetch suppliers
        const { data: suppliersData, error: suppliersError } = await supabase
          .from('inventory_suppliers')
          .select('id, name')
          .eq('is_active', true)
          .order('name');
        
        if (suppliersError) throw suppliersError;
        setSuppliers(suppliersData || []);
      } catch (error) {
        console.error('Error fetching data:', error);
        toast.error('Failed to load form data');
      }
    }
    
    fetchData();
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
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="name">Item Name *</Label>
          <Input
            id="name"
            value={formData.name}
            onChange={(e) => handleChange("name", e.target.value)}
            placeholder="Enter item name"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="category">Category *</Label>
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
          <Label htmlFor="supplier">Supplier</Label>
          <Select 
            value={formData.supplier_id || "none"} 
            onValueChange={(value) => handleChange("supplier_id", value === "none" ? null : value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select supplier" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No supplier</SelectItem>
              {suppliers.map((supplier) => (
                <SelectItem key={supplier.id} value={supplier.id}>
                  {supplier.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="price">Retail Price ($) *</Label>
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
          <Label htmlFor="cost_price">Cost Price ($)</Label>
          <Input
            id="cost_price"
            type="number"
            min="0"
            step="0.01"
            value={formData.cost_price || ""}
            onChange={(e) => handleChange("cost_price", e.target.value ? parseFloat(e.target.value) : null)}
            placeholder="0.00"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="quantity">Current Quantity *</Label>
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
          <Label htmlFor="threshold">Low Stock Alert</Label>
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

        <div className="space-y-2">
          <Label htmlFor="reorder_point">Reorder Point</Label>
          <Input
            id="reorder_point"
            type="number"
            min="0"
            value={formData.reorder_point || ""}
            onChange={(e) => handleChange("reorder_point", e.target.value ? parseInt(e.target.value, 10) : null)}
            placeholder="e.g., 20"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="reorder_quantity">Reorder Quantity</Label>
          <Input
            id="reorder_quantity"
            type="number"
            min="0"
            value={formData.reorder_quantity || ""}
            onChange={(e) => handleChange("reorder_quantity", e.target.value ? parseInt(e.target.value, 10) : null)}
            placeholder="e.g., 50"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="sku">SKU</Label>
          <Input
            id="sku"
            value={formData.sku || ""}
            onChange={(e) => handleChange("sku", e.target.value || null)}
            placeholder="e.g., ITEM-001"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="barcode">Barcode</Label>
          <Input
            id="barcode"
            value={formData.barcode || ""}
            onChange={(e) => handleChange("barcode", e.target.value || null)}
            placeholder="e.g., 123456789012"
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
