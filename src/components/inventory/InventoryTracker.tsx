
import { useState } from "react";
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
  Search, 
  Plus, 
  Edit, 
  Trash2, 
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  BarChart,
  Package
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { InventoryItemForm, InventoryItem } from "./InventoryItemForm";

// Mock data for inventory items
const mockInventoryItems = [
  { id: 1, name: "SparkMotion T-Shirt", category: "Apparel", price: 24.99, quantity: 45, threshold: 10 },
  { id: 2, name: "Water Bottle", category: "Accessories", price: 12.99, quantity: 32, threshold: 15 },
  { id: 3, name: "Resistance Bands (Set of 3)", category: "Equipment", price: 19.99, quantity: 18, threshold: 10 },
  { id: 4, name: "Yoga Mat", category: "Equipment", price: 29.99, quantity: 8, threshold: 10 },
  { id: 5, name: "Protein Powder (2lb)", category: "Nutrition", price: 39.99, quantity: 12, threshold: 5 },
  { id: 6, name: "Gym Bag", category: "Accessories", price: 34.99, quantity: 7, threshold: 8 },
  { id: 7, name: "Jump Rope", category: "Equipment", price: 14.99, quantity: 22, threshold: 10 },
  { id: 8, name: "Workout Gloves", category: "Accessories", price: 19.99, quantity: 4, threshold: 10 },
];

// Mock data for inventory statistics
const inventoryStats = [
  { name: "Total Items", value: "8", icon: Package, color: "text-gym-purple" },
  { name: "Low Stock Items", value: "3", icon: AlertTriangle, color: "text-gym-coral" },
  { name: "High Turnover", value: "2", icon: TrendingUp, color: "text-gym-blue" },
  { name: "Slow Movers", value: "1", icon: TrendingDown, color: "text-gym-teal" },
];

export function InventoryTracker() {
  const [inventoryItems, setInventoryItems] = useState(mockInventoryItems);
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddingItem, setIsAddingItem] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);

  const filteredItems = inventoryItems.filter(item => 
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.category.toLowerCase().includes(searchTerm.toLowerCase())
  );
  
  const handleAddStock = (id: number, amount: number) => {
    setInventoryItems(items => 
      items.map(item => 
        item.id === id ? { ...item, quantity: item.quantity + amount } : item
      )
    );
    
    const itemName = inventoryItems.find(item => item.id === id)?.name;
    toast.success(`Added ${amount} units to ${itemName}`);
  };
  
  const handleRemoveStock = (id: number, amount: number) => {
    const item = inventoryItems.find(item => item.id === id);
    if (!item) return;
    
    if (item.quantity < amount) {
      toast.error(`Cannot remove ${amount} units. Only ${item.quantity} in stock.`);
      return;
    }
    
    setInventoryItems(items => 
      items.map(item => 
        item.id === id ? { ...item, quantity: item.quantity - amount } : item
      )
    );
    
    toast.success(`Removed ${amount} units from ${item.name}`);
  };

  const handleEditItem = (item: InventoryItem) => {
    setEditingItem(item);
  };

  const handleAddNewItem = () => {
    setIsAddingItem(true);
  };

  const handleDeleteItem = (id: number) => {
    const item = inventoryItems.find(item => item.id === id);
    if (!item) return;
    
    setInventoryItems(items => items.filter(item => item.id !== id));
    toast.success(`Removed ${item.name} from inventory`);
  };

  const handleItemFormSuccess = () => {
    // In a real app, we would save to database
    if (editingItem) {
      setInventoryItems(items => 
        items.map(item => item.id === editingItem.id ? { ...editingItem } : item)
      );
      setEditingItem(null);
    } else {
      // Add new item with a generated ID
      const newId = Math.max(...inventoryItems.map(item => item.id)) + 1;
      setInventoryItems(items => [
        ...items,
        { 
          id: newId,
          name: "New Item",
          category: "Apparel",
          price: 20.00,
          quantity: 10,
          threshold: 5
        }
      ]);
      setIsAddingItem(false);
    }
  };

  const handleItemFormCancel = () => {
    setIsAddingItem(false);
    setEditingItem(null);
  };

  // Calculate updated stats
  const lowStockCount = inventoryItems.filter(item => item.quantity <= item.threshold).length;
  const updatedStats = [
    { ...inventoryStats[0], value: inventoryItems.length.toString() },
    { ...inventoryStats[1], value: lowStockCount.toString() },
    { ...inventoryStats[2], value: "2" }, // Keep mock data for now
    { ...inventoryStats[3], value: "1" }, // Keep mock data for now
  ];

  return (
    <div className="space-y-6">
      {/* Inventory Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {updatedStats.map((stat) => (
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

      {/* Inventory Category Distribution */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Inventory by Category</CardTitle>
          <CardDescription>Distribution of items across categories</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm font-medium">Apparel</span>
                <span className="text-sm">13%</span>
              </div>
              <Progress value={13} indicatorClassName="bg-gym-purple" />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm font-medium">Accessories</span>
                <span className="text-sm">38%</span>
              </div>
              <Progress value={38} indicatorClassName="bg-gym-blue" />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm font-medium">Equipment</span>
                <span className="text-sm">37%</span>
              </div>
              <Progress value={37} indicatorClassName="bg-gym-teal" />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm font-medium">Nutrition</span>
                <span className="text-sm">12%</span>
              </div>
              <Progress value={12} indicatorClassName="bg-gym-coral" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Inventory Table */}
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
                {filteredItems.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center h-24 text-muted-foreground">
                      No items found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredItems.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">{item.name}</TableCell>
                      <TableCell>{item.category}</TableCell>
                      <TableCell>${item.price.toFixed(2)}</TableCell>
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
                          >
                            <Plus className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="outline" 
                            size="icon" 
                            className="h-8 w-8"
                            onClick={() => handleRemoveStock(item.id, 1)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="outline" 
                            size="icon" 
                            className="h-8 w-8"
                            onClick={() => handleEditItem(item)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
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

      {/* Add/Edit Item Dialog */}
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
