import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { 
  Card, 
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { 
  Search, 
  Plus, 
  Edit, 
  Trash2, 
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Package,
  MoreVertical,
  MinusCircle,
  PlusCircle,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { InventoryItemForm, InventoryItem, Category } from "./InventoryItemForm";
import { supabase } from "@/integrations/supabase/client";

interface InventoryStat {
  name: string;
  value: string;
  icon: any;
  color: string;
}

interface CategoryDistribution {
  id: string;
  name: string;
  count: number;
  percentage: number;
  color: string;
}

export function InventoryTracker() {
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddingItem, setIsAddingItem] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryDistribution, setCategoryDistribution] = useState<CategoryDistribution[]>([]);
  const [inventoryStats, setInventoryStats] = useState<InventoryStat[]>([
    { name: "Total Items", value: "0", icon: Package, color: "text-gym-purple" },
    { name: "Low Stock Items", value: "0", icon: AlertTriangle, color: "text-gym-coral" },
    { name: "High Turnover", value: "0", icon: TrendingUp, color: "text-gym-blue" },
    { name: "Slow Movers", value: "0", icon: TrendingDown, color: "text-gym-teal" },
  ]);

  const categoryColors: Record<string, string> = {
    'Apparel': 'bg-gym-purple',
    'Equipment': 'bg-gym-teal',
    'Accessories': 'bg-gym-blue',
    'Nutrition': 'bg-gym-coral',
  };

  useEffect(() => {
    fetchInventoryData();
  }, []);

  const fetchInventoryData = async () => {
    try {
      setLoading(true);
      
      const { data: categoriesData, error: categoriesError } = await supabase
        .from('inventory_categories')
        .select('*');
      
      if (categoriesError) throw categoriesError;
      setCategories(categoriesData || []);
      
      const { data: itemsData, error: itemsError } = await supabase
        .from('inventory_items')
        .select(`
          *,
          inventory_categories (name)
        `);
      
      if (itemsError) throw itemsError;
      
      const formattedItems: InventoryItem[] = (itemsData || []).map(item => ({
        id: item.id,
        name: item.name,
        category_id: item.category_id,
        category_name: item.inventory_categories?.name || 'Unknown',
        price: item.price,
        quantity: item.quantity,
        threshold: item.threshold
      }));
      
      setInventoryItems(formattedItems);
      
      updateInventoryStats(formattedItems, categoriesData || []);
      
    } catch (error) {
      console.error('Error fetching inventory data:', error);
      toast.error('Failed to load inventory data');
    } finally {
      setLoading(false);
    }
  };

  const updateInventoryStats = (items: InventoryItem[], cats: Category[]) => {
    const lowStockCount = items.filter(item => item.quantity <= item.threshold).length;
    
    const highTurnoverCount = Math.min(2, items.length);
    const slowMoversCount = Math.min(1, items.length);
    
    setInventoryStats([
      { name: "Total Items", value: items.length.toString(), icon: Package, color: "text-gym-purple" },
      { name: "Low Stock Items", value: lowStockCount.toString(), icon: AlertTriangle, color: "text-gym-coral" },
      { name: "High Turnover", value: highTurnoverCount.toString(), icon: TrendingUp, color: "text-gym-blue" },
      { name: "Slow Movers", value: slowMoversCount.toString(), icon: TrendingDown, color: "text-gym-teal" },
    ]);
    
    if (cats.length > 0 && items.length > 0) {
      const categoryCount: Record<string, number> = {};
      
      cats.forEach(cat => {
        categoryCount[cat.id] = 0;
      });
      
      items.forEach(item => {
        if (categoryCount[item.category_id] !== undefined) {
          categoryCount[item.category_id]++;
        }
      });
      
      const distribution: CategoryDistribution[] = cats.map(cat => {
        const count = categoryCount[cat.id] || 0;
        const percentage = items.length > 0 ? Math.round((count / items.length) * 100) : 0;
        
        return {
          id: cat.id,
          name: cat.name,
          count,
          percentage,
          color: categoryColors[cat.name] || 'bg-gray-500'
        };
      });
      
      setCategoryDistribution(distribution);
    }
  };

  const filteredItems = inventoryItems.filter(item => 
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (item.category_name && item.category_name.toLowerCase().includes(searchTerm.toLowerCase()))
  );
  
  const handleAddStock = async (id: string, amount: number) => {
    try {
      const item = inventoryItems.find(item => item.id === id);
      if (!item) return;
      
      const newQuantity = item.quantity + amount;
      
      const { error } = await supabase
        .from('inventory_items')
        .update({ quantity: newQuantity })
        .eq('id', id);
      
      if (error) throw error;
      
      setInventoryItems(items => 
        items.map(item => 
          item.id === id ? { ...item, quantity: newQuantity } : item
        )
      );
      
      toast.success(`Added ${amount} units to ${item.name}`);
      
      updateInventoryStats(
        inventoryItems.map(item => item.id === id ? { ...item, quantity: newQuantity } : item),
        categories
      );
      
    } catch (error) {
      console.error('Error adding stock:', error);
      toast.error('Failed to update stock');
    }
  };

  const handleRemoveStock = async (id: string, amount: number) => {
    try {
      const item = inventoryItems.find(item => item.id === id);
      if (!item) return;
      
      if (item.quantity < amount) {
        toast.error(`Cannot remove ${amount} units. Only ${item.quantity} in stock.`);
        return;
      }
      
      const newQuantity = item.quantity - amount;
      
      const { error } = await supabase
        .from('inventory_items')
        .update({ quantity: newQuantity })
        .eq('id', id);
      
      if (error) throw error;
      
      setInventoryItems(items => 
        items.map(item => 
          item.id === id ? { ...item, quantity: newQuantity } : item
        )
      );
      
      toast.success(`Removed ${amount} units from ${item.name}`);
      
      updateInventoryStats(
        inventoryItems.map(item => item.id === id ? { ...item, quantity: newQuantity } : item),
        categories
      );
      
    } catch (error) {
      console.error('Error removing stock:', error);
      toast.error('Failed to update stock');
    }
  };

  const handleEditItem = (item: InventoryItem) => {
    setEditingItem(item);
  };

  const handleAddNewItem = () => {
    setIsAddingItem(true);
  };

  const handleDeleteItem = async (id: string) => {
    try {
      const item = inventoryItems.find(item => item.id === id);
      if (!item) return;
      
      const { error } = await supabase
        .from('inventory_items')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
      
      setInventoryItems(items => items.filter(item => item.id !== id));
      
      toast.success(`Removed ${item.name} from inventory`);
      
      updateInventoryStats(
        inventoryItems.filter(item => item.id !== id),
        categories
      );
      
    } catch (error) {
      console.error('Error deleting item:', error);
      toast.error('Failed to delete item');
    }
  };

  const handleItemFormSuccess = (item: InventoryItem) => {
    if (editingItem) {
      setInventoryItems(items => 
        items.map(i => i.id === item.id ? item : i)
      );
      setEditingItem(null);
    } else {
      setInventoryItems(items => [...items, item]);
      setIsAddingItem(false);
    }
    
    updateInventoryStats(
      editingItem 
        ? inventoryItems.map(i => i.id === item.id ? item : i)
        : [...inventoryItems, item],
      categories
    );
  };

  const handleItemFormCancel = () => {
    setIsAddingItem(false);
    setEditingItem(null);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {inventoryStats.map((stat) => (
          <Card key={stat.name}>
            <CardContent className="p-4 flex items-center gap-4">
              <div className={`rounded-full p-2 ${stat.color} bg-opacity-10`}>
                <stat.icon className={`h-5 w-5 ${stat.color}`} />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">{stat.name}</p>
                <p className="text-2xl font-semibold">{stat.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Inventory by Category</CardTitle>
          <CardDescription>Distribution of items across categories</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {categoryDistribution.map((category) => (
              <div key={category.id} className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm font-medium">{category.name}</span>
                  <span className="text-sm">{category.percentage}%</span>
                </div>
                <Progress 
                  value={category.percentage} 
                  indicatorClassName={category.color} 
                />
              </div>
            ))}
            
            {categoryDistribution.length === 0 && !loading && (
              <div className="text-center py-4 text-muted-foreground">
                No inventory data available
              </div>
            )}
            
            {loading && (
              <div className="text-center py-4 text-muted-foreground">
                Loading category data...
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <CardTitle className="text-lg">Inventory Items</CardTitle>
            <div className="flex w-full sm:w-auto">
              <div className="relative flex-1 sm:flex-initial">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search inventory..."
                  className="pl-8 w-full sm:w-[250px]"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <Button className="ml-2" size="sm" onClick={handleAddNewItem}>
                <Plus className="h-4 w-4 mr-1" />
                New Item
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center h-24 text-muted-foreground">
                      Loading inventory items...
                    </TableCell>
                  </TableRow>
                ) : filteredItems.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center h-24 text-muted-foreground">
                      No items found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredItems.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">{item.name}</TableCell>
                      <TableCell>{item.category_name}</TableCell>
                      <TableCell>${Number(item.price).toFixed(2)}</TableCell>
                      <TableCell>{item.quantity}</TableCell>
                      <TableCell>
                        {item.quantity <= item.threshold ? (
                          <Badge variant="destructive" className="bg-red-500">Low Stock</Badge>
                        ) : item.quantity <= item.threshold * 1.5 ? (
                          <Badge variant="outline" className="border-yellow-500 text-yellow-500">Medium Stock</Badge>
                        ) : (
                          <Badge variant="outline" className="border-green-500 text-green-500">In Stock</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
                          <Button 
                            variant="outline" 
                            size="icon" 
                            className="h-8 w-8"
                            onClick={() => handleAddStock(item.id, 1)}
                            title="Add Stock"
                          >
                            <PlusCircle className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="outline" 
                            size="icon" 
                            className="h-8 w-8"
                            onClick={() => handleRemoveStock(item.id, 1)}
                            title="Remove Stock"
                          >
                            <MinusCircle className="h-4 w-4" />
                          </Button>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button 
                                variant="outline" 
                                size="icon" 
                                className="h-8 w-8"
                              >
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => handleEditItem(item)}>
                                <Edit className="h-4 w-4 mr-2" />
                                Edit Item
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                className="text-red-500 focus:text-red-500"
                                onClick={() => handleDeleteItem(item.id)}
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete Item
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={isAddingItem || editingItem !== null} onOpenChange={(open) => {
        if (!open) {
          setIsAddingItem(false);
          setEditingItem(null);
        }
      }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingItem ? 'Edit Item' : 'Add New Item'}</DialogTitle>
            <DialogDescription>
              {editingItem 
                ? 'Update the inventory item details below'
                : 'Enter the details for the new inventory item'
              }
            </DialogDescription>
          </DialogHeader>

          <InventoryItemForm 
            onSuccess={handleItemFormSuccess}
            onCancel={handleItemFormCancel}
            initialItem={editingItem || undefined}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
