
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CreditCard, Download, DollarSign, Calendar, ArrowUpDown, FileText } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { format } from "date-fns";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

type Transaction = {
  id: number;
  date: Date;
  description: string;
  amount: number;
  type: 'charge' | 'payment' | 'refund';
};

export function PaymentManager() {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [view, setView] = useState("dashboard");
  const [upcomingPayments, setUpcomingPayments] = useState<any[]>([]);
  const [recentTransactions, setRecentTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(null);
  
  // Mock payment methods
  const paymentMethods = [
    {
      id: 1,
      type: "Credit Card",
      last4: "4242",
      brand: "Visa",
      expiryMonth: 12,
      expiryYear: 2024,
      isDefault: true
    },
    {
      id: 2,
      type: "Bank Account",
      last4: "1234",
      bankName: "Chase",
      accountType: "Checking",
      isDefault: false
    }
  ];
  
  // Mock ledger transactions
  const transactions: Transaction[] = [
    {
      id: 1,
      date: new Date(2023, 5, 15),
      description: "Monthly Tuition - June",
      amount: 95.00,
      type: 'charge'
    },
    {
      id: 2,
      date: new Date(2023, 5, 15),
      description: "Payment - Credit Card ****4242",
      amount: -95.00,
      type: 'payment'
    },
    {
      id: 3,
      date: new Date(2023, 4, 15),
      description: "Monthly Tuition - May",
      amount: 95.00,
      type: 'charge'
    },
    {
      id: 4,
      date: new Date(2023, 4, 15),
      description: "Payment - Credit Card ****4242",
      amount: -95.00,
      type: 'payment'
    },
    {
      id: 5,
      date: new Date(2023, 4, 1),
      description: "Camp Registration Fee",
      amount: 50.00,
      type: 'charge'
    },
    {
      id: 6,
      date: new Date(2023, 4, 1),
      description: "Payment - Credit Card ****4242",
      amount: -50.00,
      type: 'payment'
    }
  ];
  
  // States for the payment dialog
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState("0.00");
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState("1");

  // Fetch upcoming payments and recent transactions from Supabase
  useEffect(() => {
    const fetchPaymentData = async () => {
      if (!user?.id || !profile?.gym_id) {
        setLoading(false);
        return;
      }

      try {
        // Fetch students for this parent
        const { data: studentData, error: studentDataError } = await supabase
          .from('students')
          .select('id')
          .eq('parent_id', user.id)
          .eq('gym_id', profile.gym_id);
        
        if (studentDataError) throw studentDataError;

        if (studentData && studentData.length > 0) {
          const studentIds = studentData.map(s => s.id);
          const today = new Date();
          const thirtyDaysFromNow = new Date(today);
          thirtyDaysFromNow.setDate(today.getDate() + 30);

          // Fetch upcoming payments for these students
          const { data: paymentsData, error: paymentsError } = await supabase
            .from('payments')
            .select('*')
            .in('student_id', studentIds)
            .eq('gym_id', profile.gym_id)
            .gte('due_date', today.toISOString())
            .lte('due_date', thirtyDaysFromNow.toISOString())
            .eq('paid', false)
            .order('due_date', { ascending: true })
            .limit(5);

          if (paymentsError) throw paymentsError;
          setUpcomingPayments(paymentsData || []);

          // Fetch recent transactions for these students
          const { data: transactionsData, error: transactionsError } = await supabase
            .from('transactions')
            .select('*')
            .in('student_id', studentIds)
            .eq('gym_id', profile.gym_id)
            .order('date', { ascending: false })
            .limit(6);

          if (transactionsError) throw transactionsError;
          setRecentTransactions(transactionsData || []);
        } else {
          setUpcomingPayments([]);
          setRecentTransactions([]);
        }
      } catch (err) {
        console.error('Error fetching payment data:', err);
        setError('Failed to load payment data');
        setUpcomingPayments([]);
        setRecentTransactions([]);
      } finally {
        setLoading(false);
      }
    };

    fetchPaymentData();
  }, [user, profile]);
  
  // Function to make a payment
  const makePayment = async () => {
    if (!selectedPaymentId) return;
    
    try {
      const { error } = await supabase
        .from('payments')
        .update({ paid: true })
        .eq('id', selectedPaymentId);

      if (error) throw error;

      toast({ 
        title: "Success", 
        description: "Payment processed successfully"
      });
      
      // Remove the paid payment from the list
      setUpcomingPayments(upcomingPayments.filter(p => p.id !== selectedPaymentId));
      setIsPaymentDialogOpen(false);
      setSelectedPaymentId(null);
    } catch (err) {
      console.error('Error processing payment:', err);
      toast({ 
        title: "Error", 
        description: "Failed to process payment", 
        variant: "destructive" 
      });
    }
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="dashboard" className="w-full">
        <TabsList className="grid w-full md:w-auto grid-cols-3">
          <TabsTrigger value="dashboard">Payment Dashboard</TabsTrigger>
          <TabsTrigger value="methods">Payment Methods</TabsTrigger>
          <TabsTrigger value="ledger">Full Ledger</TabsTrigger>
        </TabsList>
        
        <TabsContent value="dashboard" className="space-y-6 mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <DollarSign className="mr-2 h-5 w-5" />
                Upcoming Payments
              </CardTitle>
              <CardDescription>Payments due in the next 30 days</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-4 text-muted-foreground">Loading upcoming payments...</div>
              ) : error ? (
                <div className="text-center py-4 text-destructive">{error}</div>
              ) : upcomingPayments.length > 0 ? (
                <ul className="space-y-4">
                  {upcomingPayments.map((payment) => (
                    <li key={payment.id} className="flex justify-between items-center border-b pb-3 last:border-0">
                      <div>
                        <p className="font-medium">{payment.description || 'Payment'}</p>
                        <p className="text-sm text-muted-foreground">
                          Due {format(new Date(payment.due_date), "EEE, MMM d")}
                          {payment.recurring && " • Recurring"}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <p className="font-semibold">${Number(payment.amount).toFixed(2)}</p>
                        <Button onClick={() => {
                          setPaymentAmount(Number(payment.amount).toFixed(2));
                          setSelectedPaymentId(payment.id);
                          setIsPaymentDialogOpen(true);
                        }}>
                          Pay Now
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-center py-4 text-muted-foreground">No upcoming payments</p>
              )}
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <FileText className="mr-2 h-5 w-5" />
                Recent Transactions
              </CardTitle>
              <CardDescription>Your recent payment activity</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-4 text-muted-foreground">Loading recent transactions...</div>
              ) : error ? (
                <div className="text-center py-4 text-destructive">{error}</div>
              ) : recentTransactions.length > 0 ? (
                <ul className="space-y-3">
                  {recentTransactions.slice(0, 4).map((transaction) => (
                    <li key={transaction.id} className="flex justify-between items-center pb-2 border-b last:border-0">
                      <div>
                        <p className="font-medium">{transaction.description || 'Transaction'}</p>
                        <p className="text-sm text-muted-foreground">
                          {format(new Date(transaction.date), "MMM d, yyyy")}
                        </p>
                      </div>
                      <p className={`font-semibold ${Number(transaction.amount) < 0 ? 'text-green-600' : 'text-foreground'}`}>
                        {Number(transaction.amount) < 0 ? '-' : ''}${Math.abs(Number(transaction.amount)).toFixed(2)}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-center py-4 text-muted-foreground">No recent transactions</p>
              )}
            </CardContent>
            <CardFooter>
              <Button variant="outline" className="w-full" onClick={() => {
                const ledgerTab = document.getElementById('ledger-tab');
                if (ledgerTab) {
                  const ledgerTrigger = document.querySelector('[value="ledger"]') as HTMLElement;
                  ledgerTrigger?.click();
                }
              }}>
                View Full Ledger
              </Button>
            </CardFooter>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Make a One-Time Payment</CardTitle>
              <CardDescription>Pay any custom amount with your saved payment method</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid gap-2">
                  <Label htmlFor="payment-amount">Payment Amount</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                    <Input
                      id="payment-amount"
                      placeholder="0.00"
                      className="pl-8"
                      value={paymentAmount}
                      onChange={(e) => setPaymentAmount(e.target.value)}
                    />
                  </div>
                </div>
                
                <div className="grid gap-2">
                  <Label htmlFor="payment-method">Payment Method</Label>
                  <Select defaultValue="1" onValueChange={setSelectedPaymentMethod}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {paymentMethods.map((method) => (
                        <SelectItem key={method.id} value={method.id.toString()}>
                          {method.type === "Credit Card" 
                            ? `${method.brand} ****${method.last4}` 
                            : `${method.bankName} ****${method.last4}`}
                          {method.isDefault && " (Default)"}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button className="w-full" onClick={() => setIsPaymentDialogOpen(true)}>
                Make Payment
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>
        
        <TabsContent value="methods" className="space-y-6 mt-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-medium">Your Payment Methods</h3>
            <Button>Add Payment Method</Button>
          </div>
          
          <div className="grid gap-4 md:grid-cols-2">
            {paymentMethods.map((method) => (
              <Card key={method.id} className={method.isDefault ? "border-primary" : ""}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <CardTitle className="flex items-center">
                      <CreditCard className="mr-2 h-5 w-5" />
                      {method.type === "Credit Card" ? method.brand : method.bankName}
                    </CardTitle>
                    {method.isDefault && (
                      <div className="px-2 py-1 bg-primary/10 text-primary text-xs rounded">
                        Default
                      </div>
                    )}
                  </div>
                  <CardDescription>
                    {method.type === "Credit Card" 
                      ? `**** **** **** ${method.last4}` 
                      : `${method.accountType} **** ${method.last4}`}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {method.type === "Credit Card" && (
                    <p className="text-sm text-muted-foreground">
                      Expires {method.expiryMonth}/{method.expiryYear}
                    </p>
                  )}
                </CardContent>
                <CardFooter className="flex justify-between">
                  {!method.isDefault && (
                    <Button variant="outline">Set as Default</Button>
                  )}
                  <Button variant="destructive">Remove</Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </TabsContent>
        
        <TabsContent value="ledger" id="ledger-tab" className="space-y-6 mt-4">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="flex items-center">
                    <FileText className="mr-2 h-5 w-5" />
                    Account Ledger
                  </CardTitle>
                  <CardDescription>Complete history of charges and payments</CardDescription>
                </div>
                <Button variant="outline" size="sm" className="flex items-center gap-1">
                  <Download className="h-4 w-4" />
                  Export
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <Select defaultValue="all">
                      <SelectTrigger className="w-[150px]">
                        <SelectValue placeholder="Filter by" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Transactions</SelectItem>
                        <SelectItem value="charges">Charges Only</SelectItem>
                        <SelectItem value="payments">Payments Only</SelectItem>
                        <SelectItem value="refunds">Refunds Only</SelectItem>
                      </SelectContent>
                    </Select>
                    
                    <Button variant="outline" size="sm" className="flex items-center gap-1">
                      <Calendar className="h-4 w-4" />
                      Date Range
                    </Button>
                  </div>
                  
                  <Button variant="ghost" size="sm" className="flex items-center gap-1">
                    <ArrowUpDown className="h-4 w-4" />
                    Sort
                  </Button>
                </div>
                
                <div className="rounded-md border">
                  <div className="grid grid-cols-3 p-3 bg-muted/50 font-medium text-sm">
                    <div>Date</div>
                    <div>Description</div>
                    <div className="text-right">Amount</div>
                  </div>
                  <div className="divide-y">
                    {loading ? (
                      <div className="p-3 text-center text-muted-foreground">Loading transactions...</div>
                    ) : error ? (
                      <div className="p-3 text-center text-destructive">{error}</div>
                    ) : recentTransactions.length > 0 ? (
                      recentTransactions.map((transaction) => (
                        <div key={transaction.id} className="grid grid-cols-3 p-3 text-sm">
                          <div>{format(new Date(transaction.date), "MMM d, yyyy")}</div>
                          <div>{transaction.description || 'Transaction'}</div>
                          <div className={`text-right font-medium ${Number(transaction.amount) < 0 ? 'text-green-600' : ''}`}>
                            {Number(transaction.amount) < 0 ? '-' : ''}${Math.abs(Number(transaction.amount)).toFixed(2)}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="p-3 text-center text-muted-foreground">No transactions found</div>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      
      {/* Payment Confirmation Dialog */}
      <Dialog open={isPaymentDialogOpen} onOpenChange={setIsPaymentDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Payment</DialogTitle>
            <DialogDescription>
              You're about to make a payment of ${paymentAmount}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <h4 className="font-medium text-sm">Payment Amount</h4>
              <p className="text-2xl font-bold">${paymentAmount}</p>
            </div>
            
            <Separator />
            
            <div className="space-y-2">
              <h4 className="font-medium text-sm">Payment Method</h4>
              <p>
                {paymentMethods.find(m => m.id.toString() === selectedPaymentMethod)?.type === "Credit Card" 
                  ? `${paymentMethods.find(m => m.id.toString() === selectedPaymentMethod)?.brand} ****${paymentMethods.find(m => m.id.toString() === selectedPaymentMethod)?.last4}` 
                  : `${paymentMethods.find(m => m.id.toString() === selectedPaymentMethod)?.bankName} ****${paymentMethods.find(m => m.id.toString() === selectedPaymentMethod)?.last4}`}
              </p>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPaymentDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={makePayment}>
              Confirm Payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
