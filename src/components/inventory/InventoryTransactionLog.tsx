import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Search, Download, TrendingUp, TrendingDown } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

interface Transaction {
  id: string;
  transaction_type: string;
  quantity_change: number;
  previous_quantity: number;
  new_quantity: number;
  transaction_date: string;
  reason: string | null;
  notes: string | null;
  performed_by: string | null;
  item_name?: string;
  user_name?: string;
}

export function InventoryTransactionLog() {
  const { profile } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");

  useEffect(() => {
    fetchTransactions();
  }, [profile]);

  const fetchTransactions = async () => {
    if (!profile?.gym_id) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("inventory_transactions")
        .select(`
          *,
          inventory_items!inner(name),
          users(first_name, last_name)
        `)
        .eq("gym_id", profile.gym_id)
        .order("transaction_date", { ascending: false })
        .limit(100);

      if (error) throw error;

      const formattedTransactions = data?.map((t: any) => ({
        id: t.id,
        transaction_type: t.transaction_type,
        quantity_change: t.quantity_change,
        previous_quantity: t.previous_quantity,
        new_quantity: t.new_quantity,
        transaction_date: t.transaction_date,
        reason: t.reason,
        notes: t.notes,
        performed_by: t.performed_by,
        item_name: t.inventory_items?.name,
        user_name: t.users ? `${t.users.first_name} ${t.users.last_name}` : "System",
      })) || [];

      setTransactions(formattedTransactions);
    } catch (error: any) {
      console.error("Error fetching transactions:", error);
      toast.error("Failed to load transaction history");
    } finally {
      setLoading(false);
    }
  };

  const filteredTransactions = transactions.filter((transaction) => {
    const matchesSearch = transaction.item_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         transaction.user_name?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = typeFilter === "all" || transaction.transaction_type === typeFilter;
    return matchesSearch && matchesType;
  });

  const getTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      sale: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
      purchase: "bg-green-500/10 text-green-700 dark:text-green-400",
      adjustment: "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400",
      count: "bg-purple-500/10 text-purple-700 dark:text-purple-400",
      damage: "bg-red-500/10 text-red-700 dark:text-red-400",
      theft: "bg-red-500/10 text-red-700 dark:text-red-400",
    };
    return colors[type] || "bg-gray-500/10 text-gray-700 dark:text-gray-400";
  };

  const exportToCSV = () => {
    const csv = [
      ["Date", "Item", "Type", "Change", "Previous", "New", "User", "Reason", "Notes"].join(","),
      ...filteredTransactions.map(t => [
        format(new Date(t.transaction_date), "yyyy-MM-dd HH:mm"),
        t.item_name,
        t.transaction_type,
        t.quantity_change,
        t.previous_quantity,
        t.new_quantity,
        t.user_name,
        t.reason || "",
        t.notes || ""
      ].join(","))
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `inventory-transactions-${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click();
    toast.success("Transaction log exported");
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Transaction History</CardTitle>
        <CardDescription>
          Complete audit trail of all inventory changes
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-4 mb-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by item or user..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder="Transaction type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="sale">Sales</SelectItem>
              <SelectItem value="purchase">Purchases</SelectItem>
              <SelectItem value="adjustment">Adjustments</SelectItem>
              <SelectItem value="count">Counts</SelectItem>
              <SelectItem value="damage">Damage</SelectItem>
              <SelectItem value="theft">Theft</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={exportToCSV} variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>

        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date/Time</TableHead>
                <TableHead>Item</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Change</TableHead>
                <TableHead className="text-right">Previous</TableHead>
                <TableHead className="text-right">New</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Reason/Notes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    Loading transactions...
                  </TableCell>
                </TableRow>
              ) : filteredTransactions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    No transactions found
                  </TableCell>
                </TableRow>
              ) : (
                filteredTransactions.map((transaction) => (
                  <TableRow key={transaction.id}>
                    <TableCell className="font-mono text-sm">
                      {format(new Date(transaction.transaction_date), "MM/dd/yy HH:mm")}
                    </TableCell>
                    <TableCell className="font-medium">{transaction.item_name}</TableCell>
                    <TableCell>
                      <Badge className={getTypeColor(transaction.transaction_type)}>
                        {transaction.transaction_type}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      <div className="flex items-center justify-end gap-1">
                        {transaction.quantity_change > 0 ? (
                          <>
                            <TrendingUp className="h-4 w-4 text-green-600" />
                            <span className="text-green-600">+{transaction.quantity_change}</span>
                          </>
                        ) : (
                          <>
                            <TrendingDown className="h-4 w-4 text-red-600" />
                            <span className="text-red-600">{transaction.quantity_change}</span>
                          </>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {transaction.previous_quantity}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {transaction.new_quantity}
                    </TableCell>
                    <TableCell>{transaction.user_name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {transaction.reason || transaction.notes || "—"}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
