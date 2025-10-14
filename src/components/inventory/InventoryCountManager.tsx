import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ClipboardCheck, Plus, Minus, Save, CheckCircle, AlertTriangle, Printer } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

interface InventoryItem {
  id: string;
  name: string;
  quantity: number;
  threshold: number;
  category_name?: string;
}

interface CountItem {
  item_id: string;
  system_quantity: number;
  counted_quantity: number;
  notes: string;
}

export function InventoryCountManager() {
  const { profile } = useAuth();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [countItems, setCountItems] = useState<Map<string, CountItem>>(new Map());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [countType, setCountType] = useState<string>("scheduled_nightly");
  const [countNotes, setCountNotes] = useState("");
  const [activeCountId, setActiveCountId] = useState<string | null>(null);

  useEffect(() => {
    fetchItems();
    checkActiveCount();
  }, [profile]);

  const checkActiveCount = async () => {
    if (!profile?.gym_id) return;

    const { data } = await supabase
      .from("inventory_counts")
      .select("id, status")
      .eq("gym_id", profile.gym_id)
      .eq("status", "in_progress")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (data) {
      setActiveCountId(data.id);
      await loadCountData(data.id);
    }
  };

  const loadCountData = async (countId: string) => {
    const { data } = await supabase
      .from("inventory_count_items")
      .select("*")
      .eq("count_id", countId);

    if (data) {
      const countMap = new Map<string, CountItem>();
      data.forEach((item: any) => {
        countMap.set(item.item_id, {
          item_id: item.item_id,
          system_quantity: item.system_quantity,
          counted_quantity: item.counted_quantity,
          notes: item.notes || "",
        });
      });
      setCountItems(countMap);
    }
  };

  const fetchItems = async () => {
    if (!profile?.gym_id) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("inventory_items")
        .select(`
          id,
          name,
          quantity,
          threshold,
          inventory_categories(name)
        `)
        .eq("gym_id", profile.gym_id)
        .order("name");

      if (error) throw error;

      const formattedItems = data?.map((item: any) => ({
        id: item.id,
        name: item.name,
        quantity: item.quantity,
        threshold: item.threshold,
        category_name: item.inventory_categories?.name,
      })) || [];

      setItems(formattedItems);
    } catch (error: any) {
      console.error("Error fetching items:", error);
      toast.error("Failed to load inventory items");
    } finally {
      setLoading(false);
    }
  };

  const startNewCount = async () => {
    if (!profile?.gym_id || !profile.id) return;

    try {
      const { data, error } = await supabase
        .from("inventory_counts")
        .insert({
          gym_id: profile.gym_id,
          count_date: new Date().toISOString().split("T")[0],
          count_time: new Date().toTimeString().split(" ")[0],
          count_type: countType,
          status: "in_progress",
          performed_by: profile.id,
          notes: countNotes,
        })
        .select()
        .single();

      if (error) throw error;

      setActiveCountId(data.id);
      setCountItems(new Map());
      toast.success("New count started");
    } catch (error: any) {
      console.error("Error starting count:", error);
      toast.error("Failed to start count");
    }
  };

  const updateCountedQuantity = (itemId: string, quantity: number, systemQty: number) => {
    const newCountItems = new Map(countItems);
    newCountItems.set(itemId, {
      item_id: itemId,
      system_quantity: systemQty,
      counted_quantity: Math.max(0, quantity),
      notes: newCountItems.get(itemId)?.notes || "",
    });
    setCountItems(newCountItems);
  };

  const updateCountNotes = (itemId: string, notes: string, systemQty: number) => {
    const newCountItems = new Map(countItems);
    const existing = newCountItems.get(itemId);
    newCountItems.set(itemId, {
      item_id: itemId,
      system_quantity: systemQty,
      counted_quantity: existing?.counted_quantity || systemQty,
      notes,
    });
    setCountItems(newCountItems);
  };

  const getVariance = (itemId: string, systemQty: number) => {
    const countItem = countItems.get(itemId);
    if (!countItem) return 0;
    return countItem.counted_quantity - systemQty;
  };

  const getVarianceColor = (variance: number) => {
    if (variance === 0) return "text-green-600";
    if (Math.abs(variance) <= 2) return "text-yellow-600";
    return "text-red-600";
  };

  const saveCount = async (complete: boolean = false) => {
    if (!activeCountId || !profile?.id) {
      toast.error("No active count to save");
      return;
    }

    try {
      setSaving(true);

      // Save or update count items
      const countItemsArray = Array.from(countItems.values()).map(item => ({
        count_id: activeCountId,
        item_id: item.item_id,
        system_quantity: item.system_quantity,
        counted_quantity: item.counted_quantity,
        notes: item.notes,
        counted_by: profile.id,
      }));

      // Delete existing count items for this count
      await supabase
        .from("inventory_count_items")
        .delete()
        .eq("count_id", activeCountId);

      // Insert new count items
      const { error: itemsError } = await supabase
        .from("inventory_count_items")
        .insert(countItemsArray);

      if (itemsError) throw itemsError;

      // Update count status
      const variancesFound = Array.from(countItems.values()).filter(
        item => item.counted_quantity !== item.system_quantity
      ).length;

      const { error: countError } = await supabase
        .from("inventory_counts")
        .update({
          status: complete ? "completed" : "in_progress",
          total_items_counted: countItems.size,
          variances_found: variancesFound,
          updated_at: new Date().toISOString(),
        })
        .eq("id", activeCountId);

      if (countError) throw countError;

      if (complete) {
        setActiveCountId(null);
        setCountItems(new Map());
        toast.success("Count completed successfully");
      } else {
        toast.success("Count saved as draft");
      }
    } catch (error: any) {
      console.error("Error saving count:", error);
      toast.error("Failed to save count");
    } finally {
      setSaving(false);
    }
  };

  const printCountSheet = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const content = `
      <html>
        <head>
          <title>Inventory Count Sheet - ${format(new Date(), "MM/dd/yyyy")}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            h1 { font-size: 24px; margin-bottom: 10px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; }
            .count-box { width: 60px; height: 30px; border: 1px solid #333; display: inline-block; }
          </style>
        </head>
        <body>
          <h1>Inventory Count Sheet</h1>
          <p><strong>Date:</strong> ${format(new Date(), "MM/dd/yyyy HH:mm")}</p>
          <p><strong>Count Type:</strong> ${countType.replace("_", " ")}</p>
          <table>
            <thead>
              <tr>
                <th>Item Name</th>
                <th>Category</th>
                <th>System Qty</th>
                <th>Counted Qty</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              ${items.map(item => `
                <tr>
                  <td>${item.name}</td>
                  <td>${item.category_name || "—"}</td>
                  <td style="display:none;">${item.quantity}</td>
                  <td><span class="count-box"></span></td>
                  <td></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </body>
      </html>
    `;

    printWindow.document.write(content);
    printWindow.document.close();
    printWindow.print();
  };

  const completedCount = countItems.size;
  const totalItems = items.length;
  const progressPercent = totalItems > 0 ? (completedCount / totalItems) * 100 : 0;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Inventory Count</CardTitle>
            <CardDescription>
              {activeCountId ? "Count in progress" : "Start a new inventory count"}
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={printCountSheet}>
              <Printer className="h-4 w-4 mr-2" />
              Print Sheet
            </Button>
            {!activeCountId && (
              <Button onClick={startNewCount}>
                <ClipboardCheck className="h-4 w-4 mr-2" />
                Start New Count
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {!activeCountId ? (
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Count Type</label>
              <Select value={countType} onValueChange={setCountType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="scheduled_nightly">Scheduled Nightly</SelectItem>
                  <SelectItem value="spot_check">Spot Check</SelectItem>
                  <SelectItem value="monthly_audit">Monthly Audit</SelectItem>
                  <SelectItem value="cycle_count">Cycle Count</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Notes</label>
              <Textarea
                value={countNotes}
                onChange={(e) => setCountNotes(e.target.value)}
                placeholder="Optional notes for this count..."
                rows={3}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
              <div>
                <p className="text-sm text-muted-foreground">Progress</p>
                <p className="text-2xl font-bold">{completedCount} / {totalItems}</p>
              </div>
              <div className="flex gap-2">
                <Button onClick={() => saveCount(false)} disabled={saving} variant="outline">
                  <Save className="h-4 w-4 mr-2" />
                  Save Draft
                </Button>
                <Button onClick={() => saveCount(true)} disabled={saving || countItems.size === 0}>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Complete Count
                </Button>
              </div>
            </div>

            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Item</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-right">System Qty</TableHead>
                    <TableHead>Counted Qty</TableHead>
                    <TableHead className="text-right">Variance</TableHead>
                    <TableHead>Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        Loading items...
                      </TableCell>
                    </TableRow>
                  ) : items.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        No items to count
                      </TableCell>
                    </TableRow>
                  ) : (
                    items.map((item) => {
                      const countItem = countItems.get(item.id);
                      const counted = countItem?.counted_quantity ?? item.quantity;
                      const variance = getVariance(item.id, item.quantity);
                      const hasCounted = countItems.has(item.id);

                      return (
                        <TableRow key={item.id} className={hasCounted ? "bg-muted/50" : ""}>
                          <TableCell className="font-medium">{item.name}</TableCell>
                          <TableCell>
                            {item.category_name && (
                              <Badge variant="outline">{item.category_name}</Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right text-muted-foreground">
                            {item.quantity}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Button
                                size="icon"
                                variant="outline"
                                className="h-8 w-8"
                                onClick={() => updateCountedQuantity(item.id, counted - 1, item.quantity)}
                              >
                                <Minus className="h-3 w-3" />
                              </Button>
                              <Input
                                type="number"
                                value={counted}
                                onChange={(e) => updateCountedQuantity(item.id, parseInt(e.target.value) || 0, item.quantity)}
                                className="w-20 text-center"
                              />
                              <Button
                                size="icon"
                                variant="outline"
                                className="h-8 w-8"
                                onClick={() => updateCountedQuantity(item.id, counted + 1, item.quantity)}
                              >
                                <Plus className="h-3 w-3" />
                              </Button>
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            {hasCounted && (
                              <div className={`flex items-center justify-end gap-1 font-medium ${getVarianceColor(variance)}`}>
                                {variance === 0 ? (
                                  <CheckCircle className="h-4 w-4" />
                                ) : (
                                  <AlertTriangle className="h-4 w-4" />
                                )}
                                <span>{variance > 0 ? "+" : ""}{variance}</span>
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
                            <Input
                              placeholder="Notes..."
                              value={countItem?.notes || ""}
                              onChange={(e) => updateCountNotes(item.id, e.target.value, item.quantity)}
                              className="w-full"
                            />
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
