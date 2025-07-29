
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
import { loadStripe } from '@stripe/stripe-js';

// Initialize Stripe (using test key for development - replace with your actual publishable key)
const stripePromise = loadStripe('pk_test_51234567890abcdef'); // TODO: Replace with actual Stripe publishable key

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
  const [paymentMethods, setPaymentMethods] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(null);
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState("0.00");
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>("");
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  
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

          // Fetch payment methods from Stripe
          const { data: paymentMethodsData, error: methodsError } = await supabase.functions.invoke('get-payment-methods');
          if (methodsError) {
            console.error('Error fetching payment methods:', methodsError);
            setPaymentMethods([]);
          } else {
            setPaymentMethods(paymentMethodsData?.payment_methods || []);
            // Set first method as default if available
            if (paymentMethodsData?.payment_methods && paymentMethodsData.payment_methods.length > 0) {
              setSelectedPaymentMethod(paymentMethodsData.payment_methods[0].id);
            }
          }
        } else {
          setUpcomingPayments([]);
          setRecentTransactions([]);
          setPaymentMethods([]);
        }
      } catch (err) {
        console.error('Error fetching payment data:', err);
        setError('Failed to load payment data');
        setUpcomingPayments([]);
        setRecentTransactions([]);
        setPaymentMethods([]);
      } finally {
        setLoading(false);
      }
    };

    fetchPaymentData();
  }, [user, profile]);
  
  // Function to make a payment with Stripe
  const makePayment = async () => {
    if (!selectedPaymentMethod || !paymentAmount || parseFloat(paymentAmount) <= 0) {
      toast({
        title: "Error",
        description: "Please select a payment method and enter a valid amount",
        variant: "destructive"
      });
      return;
    }

    if (!profile?.gym_id) {
      toast({
        title: "Error",
        description: "Gym information not found",
        variant: "destructive"
      });
      return;
    }

    setPaymentProcessing(true);
    
    try {
      const stripe = await stripePromise;
      if (!stripe) {
        throw new Error("Stripe failed to load");
      }

      // Check if gym has connected Stripe account
      const { data: gymStripeAccount, error: gymAccountError } = await supabase
        .from('gym_stripe_accounts')
        .select('stripe_account_id, onboarding_completed')
        .eq('gym_id', profile.gym_id)
        .single();

      if (gymAccountError || !gymStripeAccount?.stripe_account_id) {
        throw new Error("This gym hasn't set up payment processing yet. Please contact the gym to enable payments.");
      }

      if (!gymStripeAccount.onboarding_completed) {
        throw new Error("Gym payment setup is not complete. Please contact the gym to finish their Stripe onboarding.");
      }

      // Create payment intent using the new gym payment function
      const { data: paymentIntentData, error: intentError } = await supabase.functions.invoke('create-gym-payment-intent', {
        body: {
          amount: parseFloat(paymentAmount), // Send as dollars, function will convert to cents
          gymId: profile.gym_id,
          description: `Tuition/Fee payment - $${paymentAmount}`,
          platformFeePercent: 2.9, // SparkMotion platform fee
          payment_method_id: selectedPaymentMethod,
        }
      });

      if (intentError) {
        throw new Error(intentError.message || 'Failed to create payment intent');
      }

      // If this is for an existing payment (from upcoming payments)
      if (selectedPaymentId) {
        // Update the payment record with Stripe payment intent ID
        const { error: updateError } = await supabase
          .from('payments')
          .update({ 
            paid: true, 
            stripe_payment_intent_id: paymentIntentData.payment_intent_id,
            stripe_customer_id: paymentIntentData.customer_id
          })
          .eq('id', selectedPaymentId);

        if (updateError) throw updateError;

        // Remove from upcoming payments list
        setUpcomingPayments(upcomingPayments.filter(p => p.id !== selectedPaymentId));
      } else {
        // Create a new transaction record for one-time payment
        const { error: insertError } = await supabase
          .from('transactions')
          .insert({
            student_id: null, // One-time payments might not be tied to specific students
            gym_id: profile?.gym_id,
            amount: -parseFloat(paymentAmount), // Negative for payment
            date: new Date().toISOString(),
            type: 'payment',
            description: `One-time payment - $${paymentAmount}`
          });

        if (insertError) {
          console.error('Failed to create transaction record:', insertError);
          // Don't throw here, payment was successful
        }
      }

      toast({
        title: "Success",
        description: "Payment processed successfully!",
      });

      setIsPaymentDialogOpen(false);
      setSelectedPaymentId(null);
      setPaymentAmount("0.00");

      // Refresh payment data
      const fetchPaymentData = async () => {
        // Refetch recent transactions to show the new payment
        if (user?.id && profile?.gym_id) {
          const { data: studentData } = await supabase
            .from('students')
            .select('id')
            .eq('parent_id', user.id)
            .eq('gym_id', profile.gym_id);

          if (studentData && studentData.length > 0) {
            const studentIds = studentData.map(s => s.id);
            const { data: transactionsData } = await supabase
              .from('transactions')
              .select('*')
              .in('student_id', studentIds)
              .eq('gym_id', profile.gym_id)
              .order('date', { ascending: false })
              .limit(6);

            if (transactionsData) {
              setRecentTransactions(transactionsData);
            }
          }
        }
      };
      
      fetchPaymentData();

    } catch (err: any) {
      console.error('Error processing payment:', err);
      toast({
        title: "Payment Failed",
        description: err.message || "Failed to process payment. Please try again.",
        variant: "destructive"
      });
    } finally {
      setPaymentProcessing(false);
    }
  };

  // Validate payment amount
  const validateAmount = (value: string) => {
    const num = parseFloat(value);
    return !isNaN(num) && num >= 0 ? value : "0.00";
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
              {loading ? (
                <div className="text-center py-4 text-muted-foreground">Loading payment methods...</div>
              ) : error ? (
                <div className="text-center py-4 text-destructive">{error}</div>
              ) : (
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
                        onChange={(e) => setPaymentAmount(validateAmount(e.target.value))}
                      />
                    </div>
                  </div>
                  
                  <div className="grid gap-2">
                    <Label htmlFor="payment-method">Payment Method</Label>
                    <Select 
                      value={selectedPaymentMethod || undefined} 
                      onValueChange={setSelectedPaymentMethod}
                      disabled={!paymentMethods.length}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder={paymentMethods.length ? "Select a payment method" : "No payment methods available"} />
                      </SelectTrigger>
                      <SelectContent>
                        {paymentMethods.map((method) => (
                          <SelectItem key={method.id} value={method.id}>
                            {method.card 
                              ? `${method.card.brand?.toUpperCase()} ****${method.card.last4}` 
                              : `Card ****${method.card?.last4 || '****'}`}
                            {method.is_default && " (Default)"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  {paymentMethods.length === 0 && !loading && (
                    <div className="text-sm text-muted-foreground p-3 bg-muted/50 rounded">
                      No payment methods found. You'll need to add a payment method before making payments.
                    </div>
                  )}
                </div>
              )}
            </CardContent>
            <CardFooter>
              <Button 
                className="w-full" 
                onClick={() => {
                  if (!selectedPaymentMethod && paymentMethods.length === 0) {
                    toast({
                      title: "No Payment Method",
                      description: "Please add a payment method first",
                      variant: "destructive"
                    });
                    return;
                  }
                  setSelectedPaymentId(null); // Clear this for one-time payments
                  setIsPaymentDialogOpen(true);
                }}
                disabled={loading || !paymentAmount || parseFloat(paymentAmount) <= 0 || !selectedPaymentMethod || paymentProcessing}
              >
                {paymentProcessing ? "Processing..." : "Make Payment"}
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
                {(() => {
                  const method = paymentMethods.find(m => m.id === selectedPaymentMethod);
                  if (!method) return "No payment method selected";
                  return method.card 
                    ? `${method.card.brand?.toUpperCase()} ****${method.card.last4}` 
                    : `Card ****${method.card?.last4 || '****'}`;
                })()}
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
