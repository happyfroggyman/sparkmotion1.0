
import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Wallet, CreditCard, DollarSign, Receipt } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export function PaymentProcessingTab() {
  const [isLoading, setIsLoading] = useState(false);
  const [stripeConnected, setStripeConnected] = useState(false);
  const [payments, setPayments] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState("overview");
  const { toast } = useToast();
  const { user, profile } = useAuth();

  useEffect(() => {
    checkStripeConnection();
    fetchPayments();
    
    // Check for stripe_success parameter in URL
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('stripe_success') === 'true') {
      toast({
        title: "Success!",
        description: "Your Stripe account has been connected successfully.",
        variant: "default"
      });
      // Remove the parameter from URL to prevent showing the message on page refresh
      const newUrl = window.location.pathname + '?tab=payment';
      window.history.replaceState({}, document.title, newUrl);
      checkStripeConnection(); // Refresh the connection status
    }
  }, []);

  const checkStripeConnection = async () => {
    try {
      if (!profile?.gym_id) return;
      
      // Check gym_stripe_accounts table instead of gyms table
      const { data, error } = await supabase
        .from('gym_stripe_accounts')
        .select('stripe_account_id, onboarding_completed, payouts_enabled, account_status')
        .eq('gym_id', profile.gym_id)
        .single();
      
      if (error && error.code !== 'PGRST116') {
        throw error;
      }
      
      // Consider connected if account exists and onboarding is completed
      setStripeConnected(!!(data?.stripe_account_id && data?.onboarding_completed));
    } catch (error: any) {
      console.error("Error checking Stripe connection:", error.message);
    }
  };

  const fetchPayments = async () => {
    try {
      if (!profile?.gym_id) return;
      
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('gym_id', profile.gym_id)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      setPayments(data || []);
    } catch (error: any) {
      console.error("Error fetching payments:", error.message);
    }
  };

  const handleConnectStripe = async () => {
    setIsLoading(true);
    try {
      // Get session token
      const { data: sessionData } = await supabase.auth.getSession();
      const sessionToken = sessionData.session?.access_token;

      if (!sessionToken) {
        throw new Error('Not authenticated');
      }

      // Call the new onboard-gym-stripe function
      const { data, error } = await supabase.functions.invoke('onboard-gym-stripe', {
        body: JSON.stringify({ 
          gymId: profile?.gym_id,
          type: "custom" // Use custom accounts for more control
        }),
        headers: {
          Authorization: `Bearer ${sessionToken}`
        }
      });
      
      if (error) {
        throw new Error(error.message || 'Failed to onboard gym to Stripe');
      }
      
      // Redirect to Stripe
      if (data && data.url) {
        window.location.href = data.url;
      } else {
        throw new Error('Invalid response from server');
      }
    } catch (error: any) {
      console.error("Stripe onboarding error:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to connect to Stripe",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount / 100);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'paid':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid grid-cols-3 max-w-md mb-6">
          <TabsTrigger value="overview" className="flex items-center gap-2">
            <Wallet className="h-4 w-4" />
            <span>Overview</span>
          </TabsTrigger>
          <TabsTrigger value="payments" className="flex items-center gap-2">
            <Receipt className="h-4 w-4" />
            <span>Payments</span>
          </TabsTrigger>
          <TabsTrigger value="settings" className="flex items-center gap-2">
            <CreditCard className="h-4 w-4" />
            <span>Settings</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5" />
                Payment Processing Overview
              </CardTitle>
              <CardDescription>
                Manage your payment processing settings and view transaction summaries
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {stripeConnected ? (
                <div className="space-y-6">
                  <Alert className="bg-green-50 border-green-200">
                    <AlertTitle className="text-green-800">Your Stripe account is connected</AlertTitle>
                    <AlertDescription className="text-green-700">
                      You're ready to accept payments from parents and customers.
                    </AlertDescription>
                  </Alert>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-lg">Total Revenue</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-2xl font-bold">{formatCurrency(payments.reduce((sum, payment) => 
                          payment.status === 'paid' ? sum + payment.amount_total : sum, 0))}</p>
                      </CardContent>
                    </Card>
                    
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-lg">Transactions</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-2xl font-bold">{payments.length}</p>
                      </CardContent>
                    </Card>
                    
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-lg">Pending</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-2xl font-bold">{payments.filter(p => p.status === 'pending').length}</p>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              ) : (
                <div className="space-y-6 py-4">
                  <Alert>
                    <AlertTitle>Connect your Stripe account</AlertTitle>
                    <AlertDescription>
                      To start accepting payments, you need to connect your Stripe account. 
                      This will allow you to process payments from parents and customers.
                    </AlertDescription>
                  </Alert>
                  
                  <Button 
                    onClick={handleConnectStripe}
                    disabled={isLoading}
                    className="flex items-center gap-2"
                  >
                    <CreditCard className="h-4 w-4" />
                    {isLoading ? "Connecting..." : "Connect Stripe"}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payments">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Receipt className="h-5 w-5" />
                Payment History
              </CardTitle>
              <CardDescription>
                View and manage all payment transactions
              </CardDescription>
            </CardHeader>
            <CardContent>
              {payments.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Session ID</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments.map((payment) => (
                      <TableRow key={payment.id}>
                        <TableCell>{formatDate(payment.created_at)}</TableCell>
                        <TableCell>{formatCurrency(payment.amount_total)}</TableCell>
                        <TableCell>
                          <Badge className={getStatusBadgeColor(payment.status)}>
                            {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono text-xs">{payment.stripe_session_id}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-6 text-muted-foreground">
                  No payment history available yet
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Payment Settings
              </CardTitle>
              <CardDescription>
                Configure your payment processing settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {stripeConnected ? (
                <div className="space-y-4">
                  <div className="bg-gray-50 p-4 rounded-md">
                    <h3 className="font-medium mb-1">Stripe Account Status</h3>
                    <p className="text-green-600 flex items-center gap-1">
                      <span className="inline-block w-2 h-2 rounded-full bg-green-600"></span>
                      Connected
                    </p>
                  </div>
                  
                  <div>
                    <h3 className="font-medium mb-2">Payment Options</h3>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between p-3 border rounded-md">
                        <div>
                          <p className="font-medium">Credit Card Payments</p>
                          <p className="text-sm text-muted-foreground">Accept Visa, Mastercard, Amex</p>
                        </div>
                        <Badge className="bg-green-100 text-green-800">Enabled</Badge>
                      </div>
                      
                      <div className="flex items-center justify-between p-3 border rounded-md">
                        <div>
                          <p className="font-medium">Apple Pay / Google Pay</p>
                          <p className="text-sm text-muted-foreground">Digital wallet payments</p>
                        </div>
                        <Badge className="bg-green-100 text-green-800">Enabled</Badge>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="font-medium mb-2">Payout Schedule</h3>
                    <p className="text-sm text-muted-foreground">
                      Payouts are automatically processed according to your Stripe account settings. 
                      Visit your Stripe Dashboard to modify your payout schedule.
                    </p>
                    <Button variant="outline" className="mt-2" onClick={() => window.open('https://dashboard.stripe.com/', '_blank')}>
                      Go to Stripe Dashboard
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-6 space-y-4">
                  <p className="text-muted-foreground">
                    You need to connect your Stripe account to manage payment settings
                  </p>
                  <Button 
                    onClick={handleConnectStripe}
                    disabled={isLoading}
                  >
                    {isLoading ? "Connecting..." : "Connect Stripe"}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
