import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { Plus, Package, CheckCircle, XCircle, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface PurchaseOrder {
  id: string;
  po_number: string;
  supplier_id: string;
  status: string;
  order_date: string;
  expected_delivery_date: string | null;
  actual_delivery_date: string | null;
  total_items: number | null;
  total_cost: number | null;
  notes: string | null;
  created_by: string;
  approved_by: string | null;
  suppliers?: { name: string };
}

interface POItem {
  id: string;
  item_id: string;
  quantity_ordered: number;
  quantity_received: number;
  unit_cost: number;
  inventory_items?: { name: string };
}

interface Supplier {
  id: string;
  name: string;
}

interface InventoryItem {
  id: string;
  name: string;
  cost_price: number;
}

export const PurchaseOrderManager = () => {
  const { profile } = useAuth();
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedPO, setSelectedPO] = useState<string | null>(null);
  const [poItems, setPOItems] = useState<POItem[]>([]);

  // Form state
  const [supplierId, setSupplierId] = useState("");
  const [expectedDelivery, setExpectedDelivery] = useState("");
  const [notes, setNotes] = useState("");
  const [orderItems, setOrderItems] = useState<{ item_id: string; quantity: number; cost: number }[]>([
    { item_id: "", quantity: 0, cost: 0 }
  ]);

  useEffect(() => {
    if (profile?.gym_id) {
      fetchOrders();
      fetchSuppliers();
      fetchInventoryItems();
    }
  }, [profile?.gym_id]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("inventory_purchase_orders")
        .select(`
          *,
          suppliers:supplier_id (name)
        `)
        .eq("gym_id", profile?.gym_id)
        .order("order_date", { ascending: false });

      if (error) throw error;
      setOrders((data as any) || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchSuppliers = async () => {
    const { data } = await supabase
      .from("inventory_suppliers")
      .select("id, name")
      .eq("gym_id", profile?.gym_id)
      .eq("is_active", true);
    
    setSuppliers(data || []);
  };

  const fetchInventoryItems = async () => {
    const { data } = await supabase
      .from("inventory_items")
      .select("id, name, cost_price")
      .eq("gym_id", profile?.gym_id);
    
    setInventoryItems(data || []);
  };

  const fetchPOItems = async (poId: string) => {
    const { data } = await supabase
      .from("inventory_po_items")
      .select(`
        *,
        inventory_items:item_id (name)
      `)
      .eq("po_id", poId);
    
    setPOItems((data as any) || []);
  };

  const generatePONumber = () => {
    const timestamp = Date.now().toString().slice(-6);
    return `PO-${timestamp}`;
  };

  const createPurchaseOrder = async () => {
    if (!supplierId || orderItems.filter(i => i.item_id && i.quantity > 0).length === 0) {
      toast({
        title: "Error",
        description: "Please select a supplier and add at least one item",
        variant: "destructive",
      });
      return;
    }

    try {
      const validItems = orderItems.filter(i => i.item_id && i.quantity > 0);
      const totalItems = validItems.reduce((sum, item) => sum + item.quantity, 0);
      const totalCost = validItems.reduce((sum, item) => sum + (item.quantity * item.cost), 0);

      // Create PO
      const { data: po, error: poError } = await supabase
        .from("inventory_purchase_orders")
        .insert({
          gym_id: profile?.gym_id,
          po_number: generatePONumber(),
          supplier_id: supplierId,
          order_date: new Date().toISOString().split('T')[0],
          expected_delivery_date: expectedDelivery || null,
          total_items: totalItems,
          total_cost: totalCost,
          notes,
          created_by: profile?.id,
          status: "pending"
        })
        .select()
        .single();

      if (poError) throw poError;

      // Create PO items
      const { error: itemsError } = await supabase
        .from("inventory_po_items")
        .insert(
          validItems.map(item => ({
            po_id: po.id,
            item_id: item.item_id,
            quantity_ordered: item.quantity,
            quantity_received: 0,
            unit_cost: item.cost
          })) as any
        );

      if (itemsError) throw itemsError;

      toast({
        title: "Success",
        description: "Purchase order created successfully",
      });

      setIsCreateDialogOpen(false);
      resetForm();
      fetchOrders();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const receivePurchaseOrder = async (poId: string) => {
    try {
      // Get PO items
      const { data: items } = await supabase
        .from("inventory_po_items")
        .select("*")
        .eq("po_id", poId);

      if (!items) return;

      // Update inventory quantities
      for (const item of items as any[]) {
        const { data: currentItem } = await supabase
          .from("inventory_items")
          .select("quantity")
          .eq("id", item.item_id)
          .single();

        if (currentItem) {
          await supabase
            .from("inventory_items")
            .update({ quantity: currentItem.quantity + item.quantity_ordered })
            .eq("id", item.item_id);
        }

        // Update PO item as received
        await supabase
          .from("inventory_po_items")
          .update({ quantity_received: item.quantity_ordered } as any)
          .eq("id", item.id);
      }

      // Update PO status
      await supabase
        .from("inventory_purchase_orders")
        .update({
          status: "received",
          actual_delivery_date: new Date().toISOString().split('T')[0]
        } as any)
        .eq("id", poId);

      toast({
        title: "Success",
        description: "Purchase order received and inventory updated",
      });

      fetchOrders();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const cancelPurchaseOrder = async (poId: string) => {
    await supabase
      .from("inventory_purchase_orders")
      .update({ status: "cancelled" })
      .eq("id", poId);
    
    fetchOrders();
    toast({ title: "Purchase order cancelled" });
  };

  const resetForm = () => {
    setSupplierId("");
    setExpectedDelivery("");
    setNotes("");
    setOrderItems([{ item_id: "", quantity: 0, cost: 0 }]);
  };

  const addOrderItem = () => {
    setOrderItems([...orderItems, { item_id: "", quantity: 0, cost: 0 }]);
  };

  const updateOrderItem = (index: number, field: string, value: any) => {
    const updated = [...orderItems];
    updated[index] = { ...updated[index], [field]: value };
    
    // Auto-fill cost when item is selected
    if (field === "item_id" && value) {
      const item = inventoryItems.find(i => i.id === value);
      if (item) {
        updated[index].cost = item.cost_price || 0;
      }
    }
    
    setOrderItems(updated);
  };

  const removeOrderItem = (index: number) => {
    setOrderItems(orderItems.filter((_, i) => i !== index));
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      pending: "secondary",
      submitted: "default",
      received: "outline",
      cancelled: "destructive"
    };
    return <Badge variant={variants[status] || "default"}>{status}</Badge>;
  };

  if (loading) {
    return <div>Loading purchase orders...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-medium">Purchase Orders</h3>
          <p className="text-sm text-muted-foreground">Manage inventory purchase orders</p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              New Purchase Order
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create Purchase Order</DialogTitle>
              <DialogDescription>Add items to order from supplier</DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4">
              <div>
                <Label>Supplier</Label>
                <Select value={supplierId} onValueChange={setSupplierId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select supplier" />
                  </SelectTrigger>
                  <SelectContent>
                    {suppliers.map(supplier => (
                      <SelectItem key={supplier.id} value={supplier.id}>
                        {supplier.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Expected Delivery Date</Label>
                <Input
                  type="date"
                  value={expectedDelivery}
                  onChange={(e) => setExpectedDelivery(e.target.value)}
                />
              </div>

              <div>
                <Label>Items</Label>
                <div className="space-y-2 mt-2">
                  {orderItems.map((item, index) => (
                    <div key={index} className="flex gap-2 items-end">
                      <div className="flex-1">
                        <Select
                          value={item.item_id}
                          onValueChange={(val) => updateOrderItem(index, "item_id", val)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select item" />
                          </SelectTrigger>
                          <SelectContent>
                            {inventoryItems.map(invItem => (
                              <SelectItem key={invItem.id} value={invItem.id}>
                                {invItem.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="w-24">
                        <Input
                          type="number"
                          placeholder="Qty"
                          value={item.quantity || ""}
                          onChange={(e) => updateOrderItem(index, "quantity", parseInt(e.target.value) || 0)}
                        />
                      </div>
                      <div className="w-28">
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="Cost"
                          value={item.cost || ""}
                          onChange={(e) => updateOrderItem(index, "cost", parseFloat(e.target.value) || 0)}
                        />
                      </div>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => removeOrderItem(index)}
                        disabled={orderItems.length === 1}
                      >
                        <XCircle className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                  <Button variant="outline" size="sm" onClick={addOrderItem}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add Item
                  </Button>
                </div>
              </div>

              <div>
                <Label>Notes</Label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Additional notes..."
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={createPurchaseOrder}>Create Purchase Order</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Purchase Orders</CardTitle>
          <CardDescription>View and manage all purchase orders</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>PO Number</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead>Order Date</TableHead>
                <TableHead>Expected Delivery</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Total Cost</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-muted-foreground">
                    No purchase orders found
                  </TableCell>
                </TableRow>
              ) : (
                orders.map(order => (
                  <TableRow key={order.id}>
                    <TableCell className="font-medium">{order.po_number}</TableCell>
                    <TableCell>{order.suppliers?.name}</TableCell>
                    <TableCell>{new Date(order.order_date).toLocaleDateString()}</TableCell>
                    <TableCell>
                      {order.expected_delivery_date 
                        ? new Date(order.expected_delivery_date).toLocaleDateString()
                        : "-"}
                    </TableCell>
                    <TableCell>{order.total_items}</TableCell>
                    <TableCell>${order.total_cost?.toFixed(2) || '0.00'}</TableCell>
                    <TableCell>{getStatusBadge(order.status)}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        {order.status === "pending" && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => receivePurchaseOrder(order.id)}
                            >
                              <CheckCircle className="h-4 w-4 mr-1" />
                              Receive
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => cancelPurchaseOrder(order.id)}
                            >
                              <XCircle className="h-4 w-4 mr-1" />
                              Cancel
                            </Button>
                          </>
                        )}
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setSelectedPO(order.id);
                                fetchPOItems(order.id);
                              }}
                            >
                              <FileText className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>PO Details: {order.po_number}</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4">
                              <Table>
                                <TableHeader>
                                  <TableRow>
                                    <TableHead>Item</TableHead>
                                    <TableHead>Ordered</TableHead>
                                    <TableHead>Received</TableHead>
                                    <TableHead>Cost</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {poItems.map(item => (
                                    <TableRow key={item.item_id}>
                                      <TableCell>{item.inventory_items?.name}</TableCell>
                                      <TableCell>{item.quantity_ordered}</TableCell>
                                      <TableCell>{item.quantity_received}</TableCell>
                                      <TableCell>${item.unit_cost.toFixed(2)}</TableCell>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                              {order.notes && (
                                <div>
                                  <Label>Notes</Label>
                                  <p className="text-sm text-muted-foreground">{order.notes}</p>
                                </div>
                              )}
                            </div>
                          </DialogContent>
                        </Dialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};
