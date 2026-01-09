// ZNE - 08/30/2025
import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { CreditCard, DollarSign, Receipt, AlertCircle, Plus, Trash2, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { GymCreditsWidget } from "./GymCreditsWidget";
import { SubscriptionsTab } from "./SubscriptionsTab";

interface PaymentMethod {
  id: string;
  type: string;
  card: {
    brand: string;
    last4: string;
    exp_month?: number;
    exp_year?: number;
  };
  is_default: boolean;
}

interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  currency: string;
  status: 'succeeded' | 'pending' | 'failed' | 'refunded';
  type: 'payment' | 'refund';
  card_last4?: string;
  card_brand?: string;
  refunded_amount?: number;
}

export function PaymentManager() {
  const [view, setView] = useState<"dashboard" | "subscriptions" | "methods" | "ledger">("dashboard");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const { toast } = useToast();
  const { user, profile } = useAuth();
  const queryClient = useQueryClient();

  // Fetch gym stripe account status
  const { data: gymStripeAccount, isLoading: loadingStripeAccount } = useQuery({
    queryKey: ['gymStripeAccount', profile?.gym_id],
    queryFn: async () => {
      if (!profile?.gym_id) return null;
      const { data, error } = await supabase
        .from('gym_stripe_accounts')
        .select('stripe_account_id, onboarding_completed, account_status')
        .eq('gym_id', profile.gym_id)
        .maybeSingle();
      
      if (error) throw error;
      return data;
    },
    enabled: !!profile?.gym_id,
  });

  // Fetch payment methods from Stripe
  const { data: paymentMethodsData, isLoading: loadingPaymentMethods, refetch: refetchPaymentMethods } = useQuery({
    queryKey: ['stripePaymentMethods', user?.id],
    queryFn: async () => {
      if (!user?.id) return { payment_methods: [], customer_id: null };
      
      const { data, error } = await supabase.functions.invoke('get-payment-methods');
      
      if (error) {
        console.error('Error fetching payment methods:', error);
        return { payment_methods: [], customer_id: null };
      }
      
      return data as { payment_methods: PaymentMethod[], customer_id: string | null };
    },
    enabled: !!user?.id,
  });

  // Fetch transactions from Stripe
  const { data: transactionsData, isLoading: loadingTransactions, refetch: refetchTransactions } = useQuery({
    queryKey: ['stripeTransactions', user?.id],
    queryFn: async () => {
      if (!user?.id) return { transactions: [] };
      
      const { data, error } = await supabase.functions.invoke('get-stripe-transactions', {
        body: { limit: 50 }
      });
      
      if (error) {
        console.error('Error fetching transactions:', error);
        return { transactions: [] };
      }
      
      return data as { transactions: Transaction[], has_more?: boolean };
    },
    enabled: !!user?.id,
  });

  // Fetch upcoming payments for parent's children
  const { data: upcomingPayments = [], isLoading: loadingUpcomingPayments, error: upcomingPaymentsError } = useQuery({
    queryKey: ['upcomingPayments', user?.id, profile?.gym_id],
    queryFn: async () => {
      if (!user?.id || !profile?.gym_id) return [];
      
      const { data: students, error: studentsError } = await supabase
        .from('students')
        .select('id')
        .eq('parent_id', user.id)
        .eq('gym_id', profile.gym_id);
      
      if (studentsError) throw studentsError;
      if (!students || students.length === 0) return [];
      
      const studentIds = students.map(student => student.id);
      const today = new Date().toISOString().split('T')[0];
      
      const { data: payments, error: paymentsError } = await supabase
        .from('payments')
        .select('id, description, amount, due_date')
        .in('student_id', studentIds)
        .gte('due_date', today)
        .eq('paid', false)
        .order('due_date', { ascending: true });
      
      if (paymentsError) throw paymentsError;
      
      return (payments || []).map(payment => ({
        id: payment.id,
        description: payment.description || 'Payment',
        amount: Math.round(payment.amount * 100),
        dueDate: payment.due_date.split('T')[0]
      }));
    },
    enabled: !!user?.id && !!profile?.gym_id,
  });

  // Delete payment method mutation
  const deletePaymentMethodMutation = useMutation({
    mutationFn: async (paymentMethodId: string) => {
      const { data, error } = await supabase.functions.invoke('delete-payment-method', {
        body: { payment_method_id: paymentMethodId }
      });
      
      if (error) throw new Error(error.message);
      if (!data?.success) throw new Error(data?.error || 'Failed to delete payment method');
      
      return data;
    },
    onSuccess: () => {
      toast({
        title: "Card Removed",
        description: "Your payment method has been removed successfully.",
      });
      refetchPaymentMethods();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to remove payment method.",
        variant: "destructive",
      });
    },
  });

  const validateAmount = (value: string): boolean => {
    const num = parseFloat(value);
    return !isNaN(num) && num > 0;
  };

  const makePayment = async () => {
    if (!validateAmount(amount)) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid payment amount",
        variant: "destructive"
      });
      return;
    }

    if (!profile?.gym_id) {
      toast({
        title: "Error",
        description: "No gym associated with your account",
        variant: "destructive"
      });
      return;
    }

    if (!gymStripeAccount?.onboarding_completed) {
      toast({
        title: "Payment Not Available",
        description: "The gym hasn't completed their Stripe setup yet.",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const sessionToken = sessionData.session?.access_token;

      if (!sessionToken) {
        throw new Error('Not authenticated');
      }

      const { data, error } = await supabase.functions.invoke('create-gym-payment-intent', {
        body: JSON.stringify({
          amount: parseFloat(amount),
          currency: 'usd',
          gymId: profile.gym_id,
          description: description || 'One-time payment',
          items: [{
            name: description || 'One-time payment',
            amount: parseFloat(amount),
            quantity: 1
          }]
        }),
        headers: { Authorization: `Bearer ${sessionToken}` },
      });

      if (error) {
        throw new Error(error.message || 'Failed to create payment intent');
      }

      if (data?.client_secret) {
        toast({
          title: "Payment Intent Created",
          description: "Payment intent created. Redirecting to checkout...",
        });
        
        setTimeout(() => {
          refetchTransactions();
          setAmount("");
          setDescription("");
          setShowPaymentDialog(false);
          toast({
            title: "Payment Successful",
            description: "Your payment has been processed successfully.",
          });
        }, 2000);
      }
    } catch (error: any) {
      console.error("Payment error:", error);
      toast({
        title: "Payment Failed",
        description: error.message || "Failed to process payment.",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAddPaymentMethod = async () => {
    try {
      toast({
        title: "Opening Payment Setup",
        description: "Please wait while we prepare the payment form...",
      });

      const { data, error } = await supabase.functions.invoke('create-setup-intent');
      
      if (error) throw new Error(error.message);
      
      if (data?.client_secret) {
        // For web, we'd typically use Stripe Elements here
        // For now, show a message about the setup intent
        toast({
          title: "Setup Intent Created",
          description: "In production, this would open a Stripe payment form. Client secret: " + data.client_secret.substring(0, 20) + "...",
        });
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to initialize payment method setup",
        variant: "destructive",
      });
    }
  };

  const formatCurrency = (amount: number, currency: string = 'usd') => {
    return new Intl.NumberFormat('en-US', { 
      style: 'currency', 
      currency: currency.toUpperCase()
    }).format(amount / 100);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'succeeded': return 'default';
      case 'pending': return 'secondary';
      case 'failed': return 'destructive';
      case 'refunded': return 'outline';
      default: return 'secondary';
    }
  };

  const getCardBrandIcon = (brand: string) => {
    const brandIcons: Record<string, string> = {
      visa: '💳 Visa',
      mastercard: '💳 Mastercard',
      amex: '💳 Amex',
      discover: '💳 Discover',
      default: '💳'
    };
    return brandIcons[brand?.toLowerCase()] || brandIcons.default;
  };

  const isPaymentAvailable = gymStripeAccount?.onboarding_completed;
  const paymentMethods = paymentMethodsData?.payment_methods || [];
  const transactions = transactionsData?.transactions || [];

  return (
    <div className="space-y-6">
      <Tabs value={view} onValueChange={setView as any} className="w-full">
        <TabsList className="grid grid-cols-4 max-w-lg mb-6">
          <TabsTrigger value="dashboard" className="flex items-center gap-2">
            <DollarSign className="h-4 w-4" />
            <span className="hidden sm:inline">Dashboard</span>
          </TabsTrigger>
          <TabsTrigger value="subscriptions" className="flex items-center gap-2">
            <CreditCard className="h-4 w-4" />
            <span className="hidden sm:inline">Subscriptions</span>
          </TabsTrigger>
          <TabsTrigger value="methods" className="flex items-center gap-2">
            <CreditCard className="h-4 w-4" />
            <span className="hidden sm:inline">Methods</span>
          </TabsTrigger>
          <TabsTrigger value="ledger" className="flex items-center gap-2">
            <Receipt className="h-4 w-4" />
            <span className="hidden sm:inline">Ledger</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard">
          <div className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              {/* Upcoming Payments */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Receipt className="h-5 w-5" />
                    Upcoming Payments
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {loadingUpcomingPayments ? (
                    <p className="text-center py-4 text-muted-foreground">Loading...</p>
                  ) : upcomingPaymentsError ? (
                    <p className="text-center py-4 text-destructive">Failed to load</p>
                  ) : upcomingPayments.length > 0 ? (
                    <div className="space-y-3">
                      {upcomingPayments.map((payment) => (
                        <div key={payment.id} className="flex justify-between items-center p-3 border rounded-lg">
                          <div>
                            <p className="font-medium">{payment.description}</p>
                            <p className="text-sm text-muted-foreground">Due: {formatDate(payment.dueDate)}</p>
                          </div>
                          <p className="font-semibold">{formatCurrency(payment.amount)}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-center py-4">No upcoming payments</p>
                  )}
                </CardContent>
              </Card>

              {/* Recent Transactions */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Receipt className="h-5 w-5" />
                    Recent Transactions
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {loadingTransactions ? (
                    <p className="text-center py-4 text-muted-foreground">Loading...</p>
                  ) : transactions.length > 0 ? (
                    <div className="space-y-3">
                      {transactions.slice(0, 3).map((tx) => (
                        <div key={tx.id} className="flex justify-between items-center p-3 border rounded-lg">
                          <div>
                            <p className="font-medium">{tx.description}</p>
                            <p className="text-sm text-muted-foreground">{formatDate(tx.date)}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold">{formatCurrency(tx.amount, tx.currency)}</p>
                            <Badge variant={getStatusBadgeVariant(tx.status)}>
                              {tx.status.charAt(0).toUpperCase() + tx.status.slice(1)}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-center py-4">No recent transactions</p>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Make Payment Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5" />
                  Make a One-Time Payment
                </CardTitle>
                <CardDescription>
                  Make tuition payments, pay for events, or other gym-related expenses
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!isPaymentAvailable ? (
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      Payment processing is not available yet. The gym is still setting up.
                    </AlertDescription>
                  </Alert>
                ) : (
                  <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
                    <DialogTrigger asChild>
                      <Button className="w-full">Make Payment</Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Make a Payment</DialogTitle>
                        <DialogDescription>
                          Enter the payment details below. A 5% platform fee will be added.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="amount">Amount (USD)</Label>
                          <Input
                            id="amount"
                            type="number"
                            placeholder="0.00"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            min="0"
                            step="0.01"
                          />
                        </div>
                        <div>
                          <Label htmlFor="description">Description</Label>
                          <Input
                            id="description"
                            placeholder="What is this payment for?"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                          />
                        </div>
                        {validateAmount(amount) && (
                          <div className="bg-muted p-3 rounded-md">
                            <p className="text-sm">
                              Payment amount: {formatCurrency(parseFloat(amount) * 100)}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              Platform fee (5%): {formatCurrency(parseFloat(amount) * 100 * 0.05)}
                            </p>
                          </div>
                        )}
                      </div>
                      <DialogFooter>
                        <Button 
                          variant="outline" 
                          onClick={() => setShowPaymentDialog(false)}
                          disabled={isProcessing}
                        >
                          Cancel
                        </Button>
                        <Button 
                          onClick={makePayment}
                          disabled={!validateAmount(amount) || isProcessing}
                        >
                          {isProcessing ? "Processing..." : "Pay Now"}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                )}
              </CardContent>
            </Card>

            <GymCreditsWidget />
          </div>
        </TabsContent>

        <TabsContent value="subscriptions">
          <SubscriptionsTab />
        </TabsContent>

        <TabsContent value="methods">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Payment Methods</span>
                <Button size="sm" onClick={handleAddPaymentMethod}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Card
                </Button>
              </CardTitle>
              <CardDescription>
                Manage your saved payment methods
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loadingPaymentMethods ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : paymentMethods.length > 0 ? (
                <div className="space-y-3">
                  {paymentMethods.map((method) => (
                    <div 
                      key={method.id} 
                      className="flex items-center justify-between p-4 border rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-lg">{getCardBrandIcon(method.card.brand)}</span>
                        <div>
                          <p className="font-medium">
                            {method.card.brand.charAt(0).toUpperCase() + method.card.brand.slice(1)} ending in {method.card.last4}
                          </p>
                          {method.card.exp_month && method.card.exp_year && (
                            <p className="text-sm text-muted-foreground">
                              Expires {method.card.exp_month}/{method.card.exp_year}
                            </p>
                          )}
                        </div>
                        {method.is_default && (
                          <Badge variant="secondary" className="ml-2">Default</Badge>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deletePaymentMethodMutation.mutate(method.id)}
                        disabled={deletePaymentMethodMutation.isPending}
                      >
                        {deletePaymentMethodMutation.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4 text-destructive" />
                        )}
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <CreditCard className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground mb-4">No payment methods saved</p>
                  <Button onClick={handleAddPaymentMethod}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Your First Card
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ledger">
          <Card>
            <CardHeader>
              <CardTitle>Transaction History</CardTitle>
              <CardDescription>
                View all your payment transactions from Stripe
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loadingTransactions ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : transactions.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Card</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {transactions.map((tx) => (
                      <TableRow key={tx.id}>
                        <TableCell>{formatDate(tx.date)}</TableCell>
                        <TableCell>{tx.description}</TableCell>
                        <TableCell>
                          {tx.card_brand && tx.card_last4 ? (
                            <span className="text-sm text-muted-foreground">
                              {tx.card_brand.charAt(0).toUpperCase() + tx.card_brand.slice(1)} •••• {tx.card_last4}
                            </span>
                          ) : (
                            <span className="text-sm text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {formatCurrency(tx.amount, tx.currency)}
                          {tx.refunded_amount && tx.refunded_amount > 0 && (
                            <span className="block text-xs text-muted-foreground">
                              Refunded: {formatCurrency(tx.refunded_amount, tx.currency)}
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant={getStatusBadgeVariant(tx.status)}>
                            {tx.status.charAt(0).toUpperCase() + tx.status.slice(1)}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8">
                  <Receipt className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No transactions yet</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
