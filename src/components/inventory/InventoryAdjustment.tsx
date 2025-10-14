import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Minus, AlertCircle } from "lucide-react";
import { toast } from "sonner";

interface InventoryItem {
  id: string;
  name: string;
  quantity: number;
}

export function InventoryAdjustment() {
  const { profile } = useAuth();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string>("");
  const [adjustmentType, setAdjustmentType] = useState<"add" | "remove">("add");
  const [quantity, setQuantity] = useState<number>(0);
  const [reason, setReason] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchItems();
  }, [profile]);

  const fetchItems = async () => {
    if (!profile?.gym_id) return;

    try {
      const { data, error } = await supabase
        .from("inventory_items")
        .select("id, name, quantity")
        .eq("gym_id", profile.gym_id)
        .order("name");

      if (error) throw error;
      setItems(data || []);
    } catch (error: any) {
      console.error("Error fetching items:", error);
      toast.error("Failed to load inventory items");
    }
  };

  const selectedItem = items.find((item) => item.id === selectedItemId);

  const handleAdjustment = async () => {
    if (!selectedItemId || quantity <= 0 || !reason) {
      toast.error("Please fill in all required fields");
      return;
    }

    if (!profile?.gym_id || !profile.id || !selectedItem) return;

    const finalQuantityChange = adjustmentType === "add" ? quantity : -quantity;
    const newQuantity = selectedItem.quantity + finalQuantityChange;

    if (newQuantity < 0) {
      toast.error("Adjustment would result in negative inventory");
      return;
    }

    try {
      setLoading(true);

      // Update inventory quantity
      const { error: updateError } = await supabase
        .from("inventory_items")
        .update({ quantity: newQuantity })
        .eq("id", selectedItemId);

      if (updateError) throw updateError;

      // Log transaction
      await supabase.from("inventory_transactions").insert({
        gym_id: profile.gym_id,
        item_id: selectedItemId,
        transaction_type: "adjustment",
        quantity_change: finalQuantityChange,
        previous_quantity: selectedItem.quantity,
        new_quantity: newQuantity,
        reference_type: "manual_adjustment",
        performed_by: profile.id,
        reason,
        notes,
      });

      toast.success("Inventory adjusted successfully");
      
      // Reset form
      setSelectedItemId("");
      setQuantity(0);
      setReason("");
      setNotes("");
      fetchItems();
    } catch (error: any) {
      console.error("Error adjusting inventory:", error);
      toast.error("Failed to adjust inventory");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Inventory Adjustment</CardTitle>
        <CardDescription>
          Make manual adjustments to inventory quantities with required reasons
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          <div className="p-4 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900 rounded-lg">
            <div className="flex items-start gap-2">
              <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <p className="font-medium text-blue-900 dark:text-blue-100">
                  Manual Adjustment Required
                </p>
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  All adjustments are logged with reasons for audit purposes. Large adjustments may require manager approval.
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-4">
              <div>
                <Label htmlFor="item">Select Item *</Label>
                <Select value={selectedItemId} onValueChange={setSelectedItemId}>
                  <SelectTrigger id="item">
                    <SelectValue placeholder="Choose an item" />
                  </SelectTrigger>
                  <SelectContent>
                    {items.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.name} (Current: {item.quantity})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="type">Adjustment Type *</Label>
                <Select
                  value={adjustmentType}
                  onValueChange={(value: "add" | "remove") => setAdjustmentType(value)}
                >
                  <SelectTrigger id="type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="add">
                      <div className="flex items-center gap-2">
                        <Plus className="h-4 w-4" />
                        Add Inventory
                      </div>
                    </SelectItem>
                    <SelectItem value="remove">
                      <div className="flex items-center gap-2">
                        <Minus className="h-4 w-4" />
                        Remove Inventory
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="quantity">Quantity *</Label>
                <Input
                  id="quantity"
                  type="number"
                  min="1"
                  value={quantity || ""}
                  onChange={(e) => setQuantity(parseInt(e.target.value) || 0)}
                  placeholder="Enter quantity"
                />
              </div>

              <div>
                <Label htmlFor="reason">Reason *</Label>
                <Select value={reason} onValueChange={setReason}>
                  <SelectTrigger id="reason">
                    <SelectValue placeholder="Select reason" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="damaged">Damaged Goods</SelectItem>
                    <SelectItem value="stolen">Stolen Items</SelectItem>
                    <SelectItem value="found">Found Inventory</SelectItem>
                    <SelectItem value="correction">Inventory Correction</SelectItem>
                    <SelectItem value="promotion">Promotion/Giveaway</SelectItem>
                    <SelectItem value="return">Customer Return</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-4">
              {selectedItem && (
                <div className="p-4 border rounded-lg bg-muted">
                  <h3 className="font-semibold mb-3">Adjustment Preview</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Item:</span>
                      <span className="font-medium">{selectedItem.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Current Quantity:</span>
                      <span className="font-medium">{selectedItem.quantity}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Adjustment:</span>
                      <span className={adjustmentType === "add" ? "text-green-600" : "text-red-600"}>
                        {adjustmentType === "add" ? "+" : "-"}{quantity}
                      </span>
                    </div>
                    <div className="pt-2 border-t">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground font-semibold">New Quantity:</span>
                        <span className="font-bold text-lg">
                          {selectedItem.quantity + (adjustmentType === "add" ? quantity : -quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div>
                <Label htmlFor="notes">Additional Notes</Label>
                <Textarea
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add any additional context or details..."
                  rows={6}
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setSelectedItemId("");
                setQuantity(0);
                setReason("");
                setNotes("");
              }}
            >
              Clear Form
            </Button>
            <Button
              onClick={handleAdjustment}
              disabled={loading || !selectedItemId || quantity <= 0 || !reason}
            >
              {loading ? "Processing..." : "Apply Adjustment"}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
