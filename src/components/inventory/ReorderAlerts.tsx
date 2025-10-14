import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Package, ShoppingCart } from "lucide-react";
import { toast } from "sonner";

interface ReorderItem {
  id: string;
  name: string;
  quantity: number;
  reorder_point: number;
  reorder_quantity: number | null;
  category_name?: string;
  supplier_name?: string;
  cost_price: number | null;
  days_until_stockout: number;
}

export function ReorderAlerts() {
  const { profile } = useAuth();
  const [items, setItems] = useState<ReorderItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReorderItems();
  }, [profile]);

  const fetchReorderItems = async () => {
    if (!profile?.gym_id) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("inventory_items")
        .select(`
          id,
          name,
          quantity,
          reorder_point,
          reorder_quantity,
          cost_price,
          inventory_categories(name),
          inventory_suppliers(name)
        `)
        .eq("gym_id", profile.gym_id)
        .not("reorder_point", "is", null)
        .order("quantity");

      if (error) throw error;

      const formattedItems = (data || [])
        .filter((item: any) => item.quantity <= (item.reorder_point || 0))
        .map((item: any) => ({
          id: item.id,
          name: item.name,
          quantity: item.quantity,
          reorder_point: item.reorder_point,
          reorder_quantity: item.reorder_quantity,
          cost_price: item.cost_price,
          category_name: item.inventory_categories?.name,
          supplier_name: item.inventory_suppliers?.name,
          days_until_stockout: calculateDaysUntilStockout(item.quantity),
        }));

      setItems(formattedItems);
    } catch (error: any) {
      console.error("Error fetching reorder items:", error);
      toast.error("Failed to load reorder alerts");
    } finally {
      setLoading(false);
    }
  };

  const calculateDaysUntilStockout = (currentQty: number) => {
    // Simple calculation: assume 2 units sold per day
    const dailySalesRate = 2;
    return Math.floor(currentQty / dailySalesRate);
  };

  const getSeverityLevel = (quantity: number, reorderPoint: number) => {
    const ratio = quantity / reorderPoint;
    if (ratio <= 0.25) return { level: "critical", color: "bg-red-500/10 text-red-700 dark:text-red-400" };
    if (ratio <= 0.5) return { level: "urgent", color: "bg-orange-500/10 text-orange-700 dark:text-orange-400" };
    return { level: "low", color: "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400" };
  };

  const totalReorderValue = items.reduce(
    (sum, item) => sum + ((item.reorder_quantity || 0) * (item.cost_price || 0)),
    0
  );

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Reorder Alerts</CardTitle>
            <CardDescription>
              Items at or below reorder point requiring attention
            </CardDescription>
          </div>
          {items.length > 0 && (
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Estimated Reorder Value</p>
              <p className="text-2xl font-bold">${totalReorderValue.toFixed(2)}</p>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {items.length > 0 && (
          <div className="mb-4 p-4 bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-900 rounded-lg">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
              <div>
                <p className="font-medium text-yellow-900 dark:text-yellow-100">
                  {items.length} item{items.length !== 1 ? "s" : ""} need reordering
                </p>
                <p className="text-sm text-yellow-700 dark:text-yellow-300">
                  Review the items below and place orders with suppliers
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Severity</TableHead>
                <TableHead>Item</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Current Qty</TableHead>
                <TableHead className="text-right">Reorder Point</TableHead>
                <TableHead className="text-right">Suggested Order</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead className="text-right">Est. Cost</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                    Loading reorder alerts...
                  </TableCell>
                </TableRow>
              ) : items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8">
                    <Package className="h-12 w-12 mx-auto text-green-600 mb-2" />
                    <p className="text-muted-foreground">All items are well-stocked!</p>
                  </TableCell>
                </TableRow>
              ) : (
                items.map((item) => {
                  const severity = getSeverityLevel(item.quantity, item.reorder_point);
                  const estimatedCost = (item.reorder_quantity || 0) * (item.cost_price || 0);

                  return (
                    <TableRow key={item.id}>
                      <TableCell>
                        <Badge className={severity.color}>
                          {severity.level}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-medium">{item.name}</TableCell>
                      <TableCell>
                        {item.category_name && (
                          <Badge variant="outline">{item.category_name}</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <span className="font-medium text-red-600">{item.quantity}</span>
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {item.reorder_point}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {item.reorder_quantity || "—"}
                      </TableCell>
                      <TableCell>
                        {item.supplier_name || <span className="text-muted-foreground">No supplier</span>}
                      </TableCell>
                      <TableCell className="text-right">
                        {item.cost_price ? `$${estimatedCost.toFixed(2)}` : "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" variant="outline">
                          <ShoppingCart className="h-4 w-4 mr-1" />
                          Order
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
