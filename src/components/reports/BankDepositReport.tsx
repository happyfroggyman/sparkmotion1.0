import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/contexts/AuthContext";
import { format } from "date-fns";
import { Download, Banknote, CheckCircle2, Clock, DollarSign } from "lucide-react";
import { toast } from "sonner";
import {
  getDailyTransactions,
  getDepositSummary,
  createDepositBatch,
  exportDepositReportCSV,
  downloadCSV,
  type Transaction
} from "@/utils/bankDepositUtils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export function BankDepositReport() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const gymId = profile?.gym_id;

  const [dateRange, setDateRange] = useState("today");
  const [paymentMethod, setPaymentMethod] = useState("all");
  const [depositStatus, setDepositStatus] = useState<"all" | "deposited" | "pending">("all");
  const [selectedTransactions, setSelectedTransactions] = useState<Set<string>>(new Set());
  const [showDepositDialog, setShowDepositDialog] = useState(false);
  const [depositDate, setDepositDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [depositNotes, setDepositNotes] = useState("");

  const getDateRange = () => {
    const today = new Date();
    const startOfDay = new Date(today.setHours(0, 0, 0, 0));
    const endOfDay = new Date(today.setHours(23, 59, 59, 999));

    switch (dateRange) {
      case "today":
        return { start: startOfDay, end: endOfDay };
      case "yesterday": {
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        return {
          start: new Date(yesterday.setHours(0, 0, 0, 0)),
          end: new Date(yesterday.setHours(23, 59, 59, 999))
        };
      }
      case "last7days": {
        const weekAgo = new Date(today);
        weekAgo.setDate(weekAgo.getDate() - 7);
        return { start: weekAgo, end: endOfDay };
      }
      case "last30days": {
        const monthAgo = new Date(today);
        monthAgo.setDate(monthAgo.getDate() - 30);
        return { start: monthAgo, end: endOfDay };
      }
      default:
        return { start: startOfDay, end: endOfDay };
    }
  };

  const { data: transactions = [], isLoading } = useQuery({
    queryKey: ['bankDeposits', gymId, dateRange, paymentMethod, depositStatus],
    queryFn: async () => {
      if (!gymId) return [];
      const { start, end } = getDateRange();
      return getDailyTransactions(
        gymId,
        start,
        end,
        paymentMethod === 'all' ? undefined : paymentMethod,
        depositStatus === 'all' ? undefined : depositStatus
      );
    },
    enabled: !!gymId
  });

  const summary = getDepositSummary(transactions);

  const createDepositMutation = useMutation({
    mutationFn: async () => {
      if (!gymId || selectedTransactions.size === 0) return;
      return createDepositBatch(
        gymId,
        Array.from(selectedTransactions),
        new Date(depositDate),
        depositNotes
      );
    },
    onSuccess: () => {
      toast.success("Deposit batch created successfully");
      setSelectedTransactions(new Set());
      setShowDepositDialog(false);
      setDepositNotes("");
      queryClient.invalidateQueries({ queryKey: ['bankDeposits'] });
    },
    onError: (error) => {
      toast.error("Failed to create deposit batch");
      console.error(error);
    }
  });

  const handleExportCSV = () => {
    const csv = exportDepositReportCSV(transactions);
    const filename = `bank-deposit-report-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    downloadCSV(csv, filename);
    toast.success("Report exported successfully");
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const pendingIds = transactions
        .filter(t => !t.deposited)
        .map(t => t.id);
      setSelectedTransactions(new Set(pendingIds));
    } else {
      setSelectedTransactions(new Set());
    }
  };

  const handleSelectTransaction = (id: string, checked: boolean) => {
    const newSelected = new Set(selectedTransactions);
    if (checked) {
      newSelected.add(id);
    } else {
      newSelected.delete(id);
    }
    setSelectedTransactions(newSelected);
  };

  const pendingTransactions = transactions.filter(t => !t.deposited);
  const allPendingSelected = pendingTransactions.length > 0 && 
    pendingTransactions.every(t => selectedTransactions.has(t.id));

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Cash</CardTitle>
            <Banknote className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${summary.totalCash.toFixed(2)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Checks</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${summary.totalCheck.toFixed(2)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Deposited</CardTitle>
            <DollarSign className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">${summary.totalDeposited.toFixed(2)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <Clock className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">${summary.totalPending.toFixed(2)}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Bank Deposit Transactions</CardTitle>
          <CardDescription>View and manage cash and check transactions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <Select value={dateRange} onValueChange={setDateRange}>
              <SelectTrigger className="w-full md:w-[180px]">
                <SelectValue placeholder="Select date range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="yesterday">Yesterday</SelectItem>
                <SelectItem value="last7days">Last 7 Days</SelectItem>
                <SelectItem value="last30days">Last 30 Days</SelectItem>
              </SelectContent>
            </Select>

            <Select value={paymentMethod} onValueChange={setPaymentMethod}>
              <SelectTrigger className="w-full md:w-[180px]">
                <SelectValue placeholder="Payment method" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Methods</SelectItem>
                <SelectItem value="cash">Cash Only</SelectItem>
                <SelectItem value="check">Check Only</SelectItem>
              </SelectContent>
            </Select>

            <Select value={depositStatus} onValueChange={(v: any) => setDepositStatus(v)}>
              <SelectTrigger className="w-full md:w-[180px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending Only</SelectItem>
                <SelectItem value="deposited">Deposited Only</SelectItem>
              </SelectContent>
            </Select>

            <div className="flex gap-2 ml-auto">
              {selectedTransactions.size > 0 && (
                <Button onClick={() => setShowDepositDialog(true)}>
                  Mark as Deposited ({selectedTransactions.size})
                </Button>
              )}
              <Button variant="outline" onClick={handleExportCSV}>
                <Download className="h-4 w-4 mr-2" />
                Export CSV
              </Button>
            </div>
          </div>

          {/* Transactions Table */}
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <Checkbox
                      checked={allPendingSelected}
                      onCheckedChange={handleSelectAll}
                    />
                  </TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Student/Customer</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Deposit Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center">
                      Loading transactions...
                    </TableCell>
                  </TableRow>
                ) : transactions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center text-muted-foreground">
                      No transactions found for the selected filters
                    </TableCell>
                  </TableRow>
                ) : (
                  transactions.map((transaction) => (
                    <TableRow key={transaction.id}>
                      <TableCell>
                        {!transaction.deposited && (
                          <Checkbox
                            checked={selectedTransactions.has(transaction.id)}
                            onCheckedChange={(checked) => 
                              handleSelectTransaction(transaction.id, checked as boolean)
                            }
                          />
                        )}
                      </TableCell>
                      <TableCell>{format(transaction.date, 'MM/dd/yyyy HH:mm')}</TableCell>
                      <TableCell className="capitalize">{transaction.type}</TableCell>
                      <TableCell>{transaction.description}</TableCell>
                      <TableCell>{transaction.studentName || '-'}</TableCell>
                      <TableCell className="text-right font-medium">
                        ${transaction.amount.toFixed(2)}
                      </TableCell>
                      <TableCell className="capitalize">{transaction.paymentMethod}</TableCell>
                      <TableCell>
                        {transaction.deposited ? (
                          <Badge variant="secondary" className="bg-green-100 text-green-800">
                            Deposited
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="bg-orange-100 text-orange-800">
                            Pending
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {transaction.depositDate ? format(transaction.depositDate, 'MM/dd/yyyy') : '-'}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Deposit Dialog */}
      <Dialog open={showDepositDialog} onOpenChange={setShowDepositDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Deposit Batch</DialogTitle>
            <DialogDescription>
              Mark {selectedTransactions.size} transaction(s) as deposited
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="deposit-date">Deposit Date</Label>
              <Input
                id="deposit-date"
                type="date"
                value={depositDate}
                onChange={(e) => setDepositDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="deposit-notes">Notes (Optional)</Label>
              <Textarea
                id="deposit-notes"
                placeholder="Bank name, deposit slip number, etc."
                value={depositNotes}
                onChange={(e) => setDepositNotes(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDepositDialog(false)}>
              Cancel
            </Button>
            <Button onClick={() => createDepositMutation.mutate()} disabled={createDepositMutation.isPending}>
              {createDepositMutation.isPending ? "Creating..." : "Create Deposit"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
