import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DollarSign, TrendingUp, Package, AlertCircle } from "lucide-react";

interface ValuationData {
  total_items: number;
  total_quantity: number;
  total_cost_value: number;
  total_retail_value: number;
  potential_profit: number;
  profit_margin_percent: number;
  category_valuations: CategoryValuation[];
}

interface CategoryValuation {
  category: string;
  items: number;
  quantity: number;
  cost_value: number;
  retail_value: number;
  profit: number;
}

export function InventoryValuation() {
  const { profile } = useAuth();
  const [valuation, setValuation] = useState<ValuationData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchValuation();
  }, [profile]);

  const fetchValuation = async () => {
    if (!profile?.gym_id) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("inventory_items")
        .select(`
          id,
          name,
          quantity,
          price,
          cost_price,
          inventory_categories(name)
        `)
        .eq("gym_id", profile.gym_id);

      if (error) throw error;

      // Calculate valuations
      const categoryMap = new Map<string, CategoryValuation>();
      let totalCost = 0;
      let totalRetail = 0;
      let totalQty = 0;

      data?.forEach((item: any) => {
        const category = item.inventory_categories?.name || "Uncategorized";
        const costValue = (item.cost_price || 0) * item.quantity;
        const retailValue = item.price * item.quantity;
        const profit = retailValue - costValue;

        totalCost += costValue;
        totalRetail += retailValue;
        totalQty += item.quantity;

        if (!categoryMap.has(category)) {
          categoryMap.set(category, {
            category,
            items: 0,
            quantity: 0,
            cost_value: 0,
            retail_value: 0,
            profit: 0,
          });
        }

        const catVal = categoryMap.get(category)!;
        catVal.items += 1;
        catVal.quantity += item.quantity;
        catVal.cost_value += costValue;
        catVal.retail_value += retailValue;
        catVal.profit += profit;
      });

      const categoryValuations = Array.from(categoryMap.values()).sort(
        (a, b) => b.retail_value - a.retail_value
      );

      setValuation({
        total_items: data?.length || 0,
        total_quantity: totalQty,
        total_cost_value: totalCost,
        total_retail_value: totalRetail,
        potential_profit: totalRetail - totalCost,
        profit_margin_percent: totalRetail > 0 ? ((totalRetail - totalCost) / totalRetail) * 100 : 0,
        category_valuations: categoryValuations,
      });
    } catch (error: any) {
      console.error("Error fetching valuation:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          Loading inventory valuation...
        </CardContent>
      </Card>
    );
  }

  if (!valuation) return null;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Cost Value</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${valuation.total_cost_value.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">
              {valuation.total_items} items
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Retail Value</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${valuation.total_retail_value.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">
              Potential revenue
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Potential Profit</CardTitle>
            <DollarSign className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              ${valuation.potential_profit.toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground">
              {valuation.profit_margin_percent.toFixed(1)}% margin
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Units</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{valuation.total_quantity}</div>
            <p className="text-xs text-muted-foreground">
              In stock
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Valuation by Category</CardTitle>
          <CardDescription>
            Breakdown of inventory value and profit potential by category
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Items</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                  <TableHead className="text-right">Cost Value</TableHead>
                  <TableHead className="text-right">Retail Value</TableHead>
                  <TableHead className="text-right">Profit</TableHead>
                  <TableHead className="text-right">Margin %</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {valuation.category_valuations.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No valuation data available
                    </TableCell>
                  </TableRow>
                ) : (
                  valuation.category_valuations.map((cat) => {
                    const marginPercent = cat.retail_value > 0
                      ? (cat.profit / cat.retail_value) * 100
                      : 0;

                    return (
                      <TableRow key={cat.category}>
                        <TableCell className="font-medium">{cat.category}</TableCell>
                        <TableCell className="text-right">{cat.items}</TableCell>
                        <TableCell className="text-right">{cat.quantity}</TableCell>
                        <TableCell className="text-right">
                          ${cat.cost_value.toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          ${cat.retail_value.toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right">
                          <span className={cat.profit >= 0 ? "text-green-600" : "text-red-600"}>
                            ${cat.profit.toFixed(2)}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <span className={marginPercent >= 30 ? "text-green-600" : marginPercent >= 20 ? "text-yellow-600" : "text-red-600"}>
                            {marginPercent.toFixed(1)}%
                          </span>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          {valuation.profit_margin_percent < 30 && (
            <div className="mt-4 p-4 bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-900 rounded-lg">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
                <div>
                  <p className="font-medium text-yellow-900 dark:text-yellow-100">
                    Low Profit Margin Alert
                  </p>
                  <p className="text-sm text-yellow-700 dark:text-yellow-300">
                    Your overall profit margin is {valuation.profit_margin_percent.toFixed(1)}%. Consider reviewing pricing or sourcing costs.
                  </p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
