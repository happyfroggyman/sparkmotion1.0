import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, CheckCircle, RefreshCw } from "lucide-react";
import { toast } from "sonner";

interface VarianceItem {
  id: string;
  count_id: string;
  item_id: string;
  item_name: string;
  system_quantity: number;
  counted_quantity: number;
  variance: number;
  variance_reason: string | null;
  notes: string | null;
}

export function VarianceResolution() {
  const { profile } = useAuth();
  const [variances, setVariances] = useState<VarianceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);

  useEffect(() => {
    fetchVariances();
  }, [profile]);

  const fetchVariances = async () => {
    if (!profile?.gym_id) return;

    try {
      setLoading(true);
      
      // Get the most recent completed count
      const { data: recentCount } = await supabase
        .from("inventory_counts")
        .select("id")
        .eq("gym_id", profile.gym_id)
        .eq("status", "completed")
        .order("count_date", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!recentCount) {
        setVariances([]);
        setLoading(false);
        return;
      }

      // Get count items with variances
      const { data, error } = await supabase
        .from("inventory_count_items")
        .select(`
          *,
          inventory_items(name)
        `)
        .eq("count_id", recentCount.id)
        .neq("variance", 0);

      if (error) throw error;

      const formattedVariances = data?.map((item: any) => ({
        id: item.id,
        count_id: item.count_id,
        item_id: item.item_id,
        item_name: item.inventory_items?.name || "Unknown",
        system_quantity: item.system_quantity,
        counted_quantity: item.counted_quantity,
        variance: item.variance,
        variance_reason: item.variance_reason,
        notes: item.notes,
      })) || [];

      setVariances(formattedVariances);
    } catch (error: any) {
      console.error("Error fetching variances:", error);
      toast.error("Failed to load variances");
    } finally {
      setLoading(false);
    }
  };

  const updateVarianceReason = async (varianceId: string, reason: string) => {
    try {
      const { error } = await supabase
        .from("inventory_count_items")
        .update({ variance_reason: reason })
        .eq("id", varianceId);

      if (error) throw error;

      setVariances(prev =>
        prev.map(v => (v.id === varianceId ? { ...v, variance_reason: reason } : v))
      );
      toast.success("Variance reason updated");
    } catch (error: any) {
      console.error("Error updating variance reason:", error);
      toast.error("Failed to update variance reason");
    }
  };

  const updateVarianceNotes = async (varianceId: string, notes: string) => {
    try {
      const { error } = await supabase
        .from("inventory_count_items")
        .update({ notes })
        .eq("id", varianceId);

      if (error) throw error;

      setVariances(prev =>
        prev.map(v => (v.id === varianceId ? { ...v, notes } : v))
      );
      toast.success("Notes updated");
    } catch (error: any) {
      console.error("Error updating notes:", error);
      toast.error("Failed to update notes");
    }
  };

  const adjustSystemQuantity = async (variance: VarianceItem) => {
    if (!profile?.gym_id) return;

    try {
      setProcessing(variance.id);

      // Update inventory item quantity
      const { error: updateError } = await supabase
        .from("inventory_items")
        .update({ quantity: variance.counted_quantity })
        .eq("id", variance.item_id);

      if (updateError) throw updateError;

      // Log the transaction
      await supabase.from("inventory_transactions").insert({
        gym_id: profile.gym_id,
        item_id: variance.item_id,
        transaction_type: "count",
        quantity_change: variance.variance,
        previous_quantity: variance.system_quantity,
        new_quantity: variance.counted_quantity,
        reference_id: variance.count_id,
        reference_type: "inventory_count",
        performed_by: profile.id,
        reason: variance.variance_reason,
        notes: variance.notes,
      });

      // Remove from variances list
      setVariances(prev => prev.filter(v => v.id !== variance.id));
      toast.success("Inventory adjusted successfully");
    } catch (error: any) {
      console.error("Error adjusting inventory:", error);
      toast.error("Failed to adjust inventory");
    } finally {
      setProcessing(null);
    }
  };

  const ignoreVariance = async (varianceId: string) => {
    try {
      setProcessing(varianceId);
      
      // Just remove from the list, don't adjust inventory
      setVariances(prev => prev.filter(v => v.id !== varianceId));
      toast.success("Variance ignored");
    } catch (error: any) {
      console.error("Error ignoring variance:", error);
      toast.error("Failed to ignore variance");
    } finally {
      setProcessing(null);
    }
  };

  const approveAllVariances = async () => {
    if (!profile?.gym_id) return;
    
    try {
      setProcessing("all");

      for (const variance of variances) {
        // Update inventory quantity
        await supabase
          .from("inventory_items")
          .update({ quantity: variance.counted_quantity })
          .eq("id", variance.item_id);

        // Log transaction
        await supabase.from("inventory_transactions").insert({
          gym_id: profile.gym_id,
          item_id: variance.item_id,
          transaction_type: "count",
          quantity_change: variance.variance,
          previous_quantity: variance.system_quantity,
          new_quantity: variance.counted_quantity,
          reference_id: variance.count_id,
          reference_type: "inventory_count",
          performed_by: profile.id,
          reason: variance.variance_reason,
          notes: variance.notes,
        });
      }

      setVariances([]);
      toast.success("All variances resolved");
    } catch (error: any) {
      console.error("Error approving all variances:", error);
      toast.error("Failed to approve all variances");
    } finally {
      setProcessing(null);
    }
  };

  const getSeverityColor = (variance: number) => {
    const absVariance = Math.abs(variance);
    if (absVariance <= 2) return "text-yellow-600";
    if (absVariance <= 5) return "text-orange-600";
    return "text-red-600";
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Variance Resolution</CardTitle>
            <CardDescription>
              Review and resolve inventory count variances
            </CardDescription>
          </div>
          {variances.length > 0 && (
            <Button
              onClick={approveAllVariances}
              disabled={processing === "all"}
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Approve All
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="text-center py-8 text-muted-foreground">
            Loading variances...
          </div>
        ) : variances.length === 0 ? (
          <div className="text-center py-8">
            <CheckCircle className="h-12 w-12 mx-auto text-green-600 mb-2" />
            <p className="text-muted-foreground">No variances to resolve</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="p-4 bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-900 rounded-lg">
              <div className="flex items-start gap-2">
                <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
                <div>
                  <p className="font-medium text-yellow-900 dark:text-yellow-100">
                    {variances.length} variance{variances.length !== 1 ? "s" : ""} found
                  </p>
                  <p className="text-sm text-yellow-700 dark:text-yellow-300">
                    Review each item and choose to adjust inventory or ignore the variance
                  </p>
                </div>
              </div>
            </div>

            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Item</TableHead>
                    <TableHead className="text-right">System</TableHead>
                    <TableHead className="text-right">Counted</TableHead>
                    <TableHead className="text-right">Variance</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Notes</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {variances.map((variance) => (
                    <TableRow key={variance.id}>
                      <TableCell className="font-medium">{variance.item_name}</TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {variance.system_quantity}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {variance.counted_quantity}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className={`flex items-center justify-end gap-1 font-bold ${getSeverityColor(variance.variance)}`}>
                          <AlertTriangle className="h-4 w-4" />
                          <span>{variance.variance > 0 ? "+" : ""}{variance.variance}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Select
                          value={variance.variance_reason || ""}
                          onValueChange={(value) => updateVarianceReason(variance.id, value)}
                        >
                          <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Select reason" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="shrinkage">Shrinkage</SelectItem>
                            <SelectItem value="damage">Damage</SelectItem>
                            <SelectItem value="theft">Theft</SelectItem>
                            <SelectItem value="miscounted">Miscounted</SelectItem>
                            <SelectItem value="receiving_error">Receiving Error</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <Textarea
                          value={variance.notes || ""}
                          onChange={(e) => updateVarianceNotes(variance.id, e.target.value)}
                          placeholder="Add notes..."
                          rows={2}
                          className="min-w-[200px]"
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            size="sm"
                            onClick={() => adjustSystemQuantity(variance)}
                            disabled={processing === variance.id}
                          >
                            <RefreshCw className="h-4 w-4 mr-1" />
                            Adjust
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => ignoreVariance(variance.id)}
                            disabled={processing === variance.id}
                          >
                            Ignore
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
