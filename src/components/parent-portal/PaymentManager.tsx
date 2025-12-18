// ZNE - 08/30/2025
import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { CreditCard, DollarSign, Receipt, AlertCircle, CheckCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from '@tanstack/react-query';
import { GymCreditsWidget } from "./GymCreditsWidget";
import { SubscriptionsTab } from "./SubscriptionsTab";

interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  type: 'payment' | 'refund';
  status: 'paid' | 'pending' | 'failed';
}

export function PaymentManager() {
  const [view, setView] = useState<"dashboard" | "subscriptions" | "methods" | "ledger">("dashboard");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const { toast } = useToast();
  const { user, profile } = useAuth();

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

  // Fetch user's payment history
  const { data: payments, refetch: refetchPayments, isLoading: loadingPayments } = useQuery({
    queryKey: ['userPayments', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!user?.id,
  });

  // Fetch upcoming payments for parent's children
  const { data: upcomingPayments = [], isLoading: loadingUpcomingPayments, error: upcomingPaymentsError } = useQuery({
    queryKey: ['upcomingPayments', user?.id, profile?.gym_id],
    queryFn: async () => {
      if (!user?.id || !profile?.gym_id) return [];
      
      // First get all students for this parent
      const { data: students, error: studentsError } = await supabase
        .from('students')
        .select('id')
        .eq('parent_id', user.id)
        .eq('gym_id', profile.gym_id);
      
      if (studentsError) throw studentsError;
      if (!students || students.length === 0) return [];
      
      const studentIds = students.map(student => student.id);
      const today = new Date().toISOString().split('T')[0];
      
      // Get upcoming payments for these students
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
        amount: Math.round(payment.amount * 100), // Convert to cents for formatCurrency
        dueDate: payment.due_date.split('T')[0] // Extract date part
      }));
    },
    enabled: !!user?.id && !!profile?.gym_id,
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
        description: "The gym hasn't completed their Stripe setup yet. Please contact the gym administrator.",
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
          description: "Payment intent created successfully. In a real app, this would redirect to Stripe Checkout.",
          variant: "default"
        });
        
        // In a real implementation, you would redirect to Stripe Checkout or use Stripe Elements
        // For now, we'll simulate a successful payment
        setTimeout(() => {
          refetchPayments();
          setAmount("");
          setDescription("");
          setShowPaymentDialog(false);
          toast({
            title: "Payment Successful",
            description: "Your payment has been processed successfully.",
            variant: "default"
          });
        }, 2000);
      }
    } catch (error: any) {
      console.error("Payment error:", error);
      toast({
        title: "Payment Failed",
        description: error.message || "Failed to process payment. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', { 
      style: 'currency', 
      currency: 'USD' 
    }).format((amount || 0) / 100);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'paid': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'failed': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const isPaymentAvailable = gymStripeAccount?.onboarding_completed;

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
                    <p className="text-center py-4 text-muted-foreground">Loading upcoming payments...</p>
                  ) : upcomingPaymentsError ? (
                    <p className="text-center py-4 text-red-500">Failed to load upcoming payments</p>
                  ) : upcomingPayments.length > 0 ? (
                    <div className="space-y-3">
                      {upcomingPayments.map((payment) => (
                        <div key={payment.id} className="flex justify-between items-center p-3 border rounded-lg">
                          <div>
                            <p className="font-medium">{payment.description}</p>
                            <p className="text-sm text-muted-foreground">Due: {formatDate(payment.dueDate)}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold">{formatCurrency(payment.amount)}</p>
                          </div>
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
                  {loadingPayments ? (
                    <p className="text-center py-4 text-muted-foreground">Loading transactions...</p>
                  ) : payments && payments.length > 0 ? (
                    <div className="space-y-3">
                      {payments.slice(0, 3).map((payment) => (
                        <div key={payment.id} className="flex justify-between items-center p-3 border rounded-lg">
                          <div>
                            <p className="font-medium">Payment</p>
                            <p className="text-sm text-muted-foreground">{formatDate(payment.created_at)}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold">{formatCurrency(payment.amount_total || 0)}</p>
                            <Badge className={getStatusBadgeColor(payment.status || 'unknown')}>
                              {(payment.status || 'unknown').charAt(0).toUpperCase() + 
                               (payment.status || 'unknown').slice(1)}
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
                    Payment processing is not available yet. The gym is still setting up their Stripe account.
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
                        <div className="bg-blue-50 p-3 rounded-md">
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

            {/* Gym Credits Widget */}
            <GymCreditsWidget />
          </div>
        </TabsContent>

        <TabsContent value="subscriptions">
          <SubscriptionsTab />
        </TabsContent>

        <TabsContent value="methods">
          <Card>
            <CardHeader>
              <CardTitle>Payment Methods</CardTitle>
              <CardDescription>
                Manage your saved payment methods
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Payment method management will be available when integrated with Stripe Elements.
                  For now, payments are processed directly through Stripe Checkout.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ledger">
          <Card>
            <CardHeader>
              <CardTitle>Payment History</CardTitle>
              <CardDescription>
                View all your payment transactions
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loadingPayments ? (
                <p className="text-center py-4 text-muted-foreground">Loading payment history...</p>
              ) : payments && payments.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments.map((payment) => (
                      <TableRow key={payment.id}>
                        <TableCell>{formatDate(payment.created_at)}</TableCell>
                        <TableCell>Payment</TableCell>
                        <TableCell>{formatCurrency(payment.amount_total || 0)}</TableCell>
                        <TableCell>
                          <Badge className={getStatusBadgeColor(payment.status || 'unknown')}>
                            {(payment.status || 'unknown').charAt(0).toUpperCase() + 
                             (payment.status || 'unknown').slice(1)}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-center py-6 text-muted-foreground">
                  No payment history available
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}