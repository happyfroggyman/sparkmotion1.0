import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Eye, Download } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

interface Count {
  id: string;
  count_date: string;
  count_type: string;
  status: string;
  total_items_counted: number;
  variances_found: number;
  performed_by: string | null;
  user_name?: string;
  notes: string | null;
}

interface CountDetail {
  item_name: string;
  system_quantity: number;
  counted_quantity: number;
  variance: number;
  variance_reason: string | null;
  notes: string | null;
}

export function CountHistory() {
  const { profile } = useAuth();
  const [counts, setCounts] = useState<Count[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCount, setSelectedCount] = useState<Count | null>(null);
  const [countDetails, setCountDetails] = useState<CountDetail[]>([]);
  const [detailsOpen, setDetailsOpen] = useState(false);

  useEffect(() => {
    fetchCounts();
  }, [profile]);

  const fetchCounts = async () => {
    if (!profile?.gym_id) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("inventory_counts")
        .select(`
          *,
          users(first_name, last_name)
        `)
        .eq("gym_id", profile.gym_id)
        .order("count_date", { ascending: false })
        .order("created_at", { ascending: false });

      if (error) throw error;

      const formattedCounts = data?.map((count: any) => ({
        id: count.id,
        count_date: count.count_date,
        count_type: count.count_type,
        status: count.status,
        total_items_counted: count.total_items_counted || 0,
        variances_found: count.variances_found || 0,
        performed_by: count.performed_by,
        user_name: count.users ? `${count.users.first_name} ${count.users.last_name}` : "Unknown",
        notes: count.notes,
      })) || [];

      setCounts(formattedCounts);
    } catch (error: any) {
      console.error("Error fetching counts:", error);
      toast.error("Failed to load count history");
    } finally {
      setLoading(false);
    }
  };

  const viewCountDetails = async (count: Count) => {
    try {
      const { data, error } = await supabase
        .from("inventory_count_items")
        .select(`
          *,
          inventory_items(name)
        `)
        .eq("count_id", count.id);

      if (error) throw error;

      const details = data?.map((item: any) => ({
        item_name: item.inventory_items?.name || "Unknown",
        system_quantity: item.system_quantity,
        counted_quantity: item.counted_quantity,
        variance: item.variance,
        variance_reason: item.variance_reason,
        notes: item.notes,
      })) || [];

      setCountDetails(details);
      setSelectedCount(count);
      setDetailsOpen(true);
    } catch (error: any) {
      console.error("Error fetching count details:", error);
      toast.error("Failed to load count details");
    }
  };

  const exportCount = (count: Count) => {
    const csv = [
      ["Count Date", "Count Type", "Status", "Items Counted", "Variances", "Performed By"].join(","),
      [
        count.count_date,
        count.count_type,
        count.status,
        count.total_items_counted,
        count.variances_found,
        count.user_name,
      ].join(","),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `count-${count.count_date}.csv`;
    a.click();
    toast.success("Count exported");
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      in_progress: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
      completed: "bg-green-500/10 text-green-700 dark:text-green-400",
      approved: "bg-purple-500/10 text-purple-700 dark:text-purple-400",
    };
    return colors[status] || "bg-gray-500/10 text-gray-700 dark:text-gray-400";
  };

  const getTypeLabel = (type: string) => {
    return type.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Count History</CardTitle>
          <CardDescription>
            View all previous inventory counts and their results
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Items Counted</TableHead>
                  <TableHead className="text-right">Variances</TableHead>
                  <TableHead>Performed By</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      Loading count history...
                    </TableCell>
                  </TableRow>
                ) : counts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No counts found
                    </TableCell>
                  </TableRow>
                ) : (
                  counts.map((count) => (
                    <TableRow key={count.id}>
                      <TableCell className="font-medium">
                        {format(new Date(count.count_date), "MMM dd, yyyy")}
                      </TableCell>
                      <TableCell>{getTypeLabel(count.count_type)}</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(count.status)}>
                          {count.status.replace("_", " ")}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">{count.total_items_counted}</TableCell>
                      <TableCell className="text-right">
                        {count.variances_found > 0 ? (
                          <span className="text-yellow-600 font-medium">{count.variances_found}</span>
                        ) : (
                          <span className="text-green-600">0</span>
                        )}
                      </TableCell>
                      <TableCell>{count.user_name}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => viewCountDetails(count)}
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            View
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => exportCount(count)}
                          >
                            <Download className="h-4 w-4" />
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

      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Count Details - {selectedCount && format(new Date(selectedCount.count_date), "MMM dd, yyyy")}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {selectedCount && (
              <div className="grid grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
                <div>
                  <p className="text-sm text-muted-foreground">Type</p>
                  <p className="font-medium">{getTypeLabel(selectedCount.count_type)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Status</p>
                  <Badge className={getStatusColor(selectedCount.status)}>
                    {selectedCount.status.replace("_", " ")}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Items Counted</p>
                  <p className="font-medium">{selectedCount.total_items_counted}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Variances Found</p>
                  <p className="font-medium">{selectedCount.variances_found}</p>
                </div>
                {selectedCount.notes && (
                  <div className="col-span-2">
                    <p className="text-sm text-muted-foreground">Notes</p>
                    <p className="font-medium">{selectedCount.notes}</p>
                  </div>
                )}
              </div>
            )}

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead className="text-right">System</TableHead>
                  <TableHead className="text-right">Counted</TableHead>
                  <TableHead className="text-right">Variance</TableHead>
                  <TableHead>Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {countDetails.map((detail, index) => (
                  <TableRow key={index}>
                    <TableCell className="font-medium">{detail.item_name}</TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {detail.system_quantity}
                    </TableCell>
                    <TableCell className="text-right">{detail.counted_quantity}</TableCell>
                    <TableCell className="text-right">
                      <span
                        className={
                          detail.variance === 0
                            ? "text-green-600"
                            : Math.abs(detail.variance) <= 2
                            ? "text-yellow-600"
                            : "text-red-600"
                        }
                      >
                        {detail.variance > 0 ? "+" : ""}
                        {detail.variance}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {detail.notes || "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
