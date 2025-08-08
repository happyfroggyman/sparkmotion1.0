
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
import { useQuery } from '@tanstack/react-query';

export function PaymentProcessingTab() {
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const { toast } = useToast();
  const { user, profile } = useAuth();

  // Debug logging for auth context
  useEffect(() => {
    console.log('PaymentProcessingTab - Auth context:', { user, profile });
    console.log('PaymentProcessingTab - profile.gym_id:', profile?.gym_id);
  }, [user, profile]);

  const { data: stripeData, refetch: refetchStripe, error: stripeError, isLoading: stripeLoading } = useQuery({
    queryKey: ['stripeConnection', profile?.gym_id],
    queryFn: async () => {
      console.log('PaymentProcessingTab - Starting Stripe query for gym_id:', profile?.gym_id);
      if (!profile?.gym_id) {
        console.warn('PaymentProcessingTab - No gym_id available, returning null');
        return null;
      }
      
      console.log('PaymentProcessingTab - Executing Supabase query...');
      const { data, error } = await supabase
        .from('gym_stripe_accounts')
        .select('stripe_account_id, onboarding_completed, payouts_enabled, account_status')
        .eq('gym_id', profile.gym_id)
        .maybeSingle();
      
      if (error) {
        console.error('PaymentProcessingTab - Stripe connection query error:', error);
        throw error;
      }
      
      console.log('PaymentProcessingTab - Stripe query successful, data:', data);
      return data;
    },
    enabled: !!profile?.gym_id,
    retry: 2,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Handle stripe error separately
  useEffect(() => {
    if (stripeError) {
      console.error('Stripe data query failed:', stripeError);
      toast({
        title: "Error",
        description: "Failed to load Stripe connection data. Please refresh the page.",
        variant: "destructive"
      });
    }
  }, [stripeError, toast]);

  // Debug logging for query states
  useEffect(() => {
    console.log('PaymentProcessingTab - Query states:', {
      stripeLoading,
      stripeError,
      stripeData,
      profileGymId: profile?.gym_id,
      queryEnabled: !!profile?.gym_id
    });
  }, [stripeLoading, stripeError, stripeData, profile?.gym_id]);

  const { data: payments, refetch: refetchPayments, error: paymentsError } = useQuery({
    queryKey: ['payments', profile?.gym_id],
    queryFn: async () => {
      if (!profile?.gym_id) return [];
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('gym_id', profile.gym_id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!profile?.gym_id,
  });

  // Handle payments error separately
  useEffect(() => {
    if (paymentsError) {
      console.error('Payments data query failed:', paymentsError);
      toast({
        title: "Error", 
        description: "Failed to load payment history. Please refresh the page.",
        variant: "destructive"
      });
    }
  }, [paymentsError, toast]);

  useEffect(() => {
    // Check for stripe_success parameter in URL
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('stripe_success') === 'true') {
      toast({
        title: "Success!",
        description: "Your Stripe account has been connected successfully.",
        variant: "default"
      });
      // Remove the parameter from URL
      const newUrl = window.location.pathname + '?tab=payment';
      window.history.replaceState({}, document.title, newUrl);
      refetchStripe(); // Refresh connection status
    }
  }, []);

    const handleConnectStripe = async () => {
      setIsLoading(true);
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const sessionToken = sessionData.session?.access_token;

        if (!sessionToken) {
          console.error('PaymentProcessingTab - No session token available');
          throw new Error('Not authenticated - please log in again');
        }

        if (!profile?.gym_id) {
          console.error('PaymentProcessingTab - No gym_id in profile:', profile);
          throw new Error('No gym ID found in profile - please refresh and try again');
        }

        console.log('PaymentProcessingTab - Starting Stripe connection for gym:', profile.gym_id);
        console.log('PaymentProcessingTab - User info:', { userId: user?.id, email: user?.email });

        const requestBody = { 
          gymId: profile.gym_id,
          type: "custom"
        };
        console.log('PaymentProcessingTab - Request body:', requestBody);

        const { data, error } = await supabase.functions.invoke('onboard-gym-stripe', {
          body: requestBody,
          headers: {
            Authorization: `Bearer ${sessionToken}`
          }
        });
        
        console.log('PaymentProcessingTab - Edge function response:', { data, error });
        
        if (error) {
          console.error('PaymentProcessingTab - Edge function error details:', {
            message: error.message,
            name: error.name,
            stack: error.stack,
            context: error.context
          });
          
          // Handle specific error types
          let errorMessage = 'Failed to connect to Stripe';
          if (error.message) {
            if (error.message.includes('FunctionsHttpError')) {
              errorMessage = 'Server error occurred. Please check the logs or try again later.';
            } else {
              errorMessage = error.message;
            }
          } else if (typeof error === 'string') {
            errorMessage = error;
          }
          
          throw new Error(errorMessage);
        }
        
        if (data?.error) {
          console.error('PaymentProcessingTab - Server returned error:', data.error);
          throw new Error(`Server error: ${data.error}`);
        }
        
        if (data && data.url) {
          console.log('PaymentProcessingTab - Success! Redirecting to Stripe onboarding:', data.url);
          // Open in same window to maintain session
          window.location.href = data.url;
        } else {
          console.error('PaymentProcessingTab - Invalid response structure:', data);
          throw new Error('Invalid response from server - no onboarding URL provided');
        }
      } catch (error: any) {
        console.error("PaymentProcessingTab - Comprehensive error details:", {
          message: error.message,
          name: error.name,
          stack: error.stack,
          cause: error.cause,
          gymId: profile?.gym_id,
          userId: user?.id
        });
        
        let displayMessage = "Failed to connect to Stripe.";
        if (error.message) {
          displayMessage = error.message;
        }
        
        // Add more specific error messages based on common issues
        if (error.message?.includes('STRIPE_SECRET_KEY')) {
          displayMessage = "Stripe is not configured. Please contact support.";
        } else if (error.message?.includes('No user found')) {
          displayMessage = "User not found for this gym. Please contact support.";
        } else if (error.message?.includes('permission')) {
          displayMessage = "You don't have permission to connect Stripe for this gym.";
        } else if (error.message?.includes('Authentication error')) {
          displayMessage = "Authentication failed. Please log out and log back in.";
        } else if (error.message?.includes('Server error')) {
          displayMessage = "Server error occurred. Please check the edge function logs.";
        }
        
        toast({
          title: "Connection Error",
          description: displayMessage,
          variant: "destructive"
        });
      } finally {
        setIsLoading(false);
      }
    };

  const handleCompleteOnboarding = async () => {
    setIsLoading(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const sessionToken = sessionData.session?.access_token;

      if (!sessionToken) {
        throw new Error('Not authenticated - please log in again');
      }

      if (!profile?.gym_id) {
        throw new Error('No gym ID found in profile - please refresh and try again');
      }

      console.log('PaymentProcessingTab - Completing onboarding for gym:', profile.gym_id);

      const { data, error } = await supabase.functions.invoke('stripe-account-link', {
        body: { gymId: profile.gym_id },
        headers: {
          Authorization: `Bearer ${sessionToken}`
        }
      });

      if (error) {
        console.error('PaymentProcessingTab - Account link error:', error);
        throw new Error(error.message || 'Failed to generate onboarding link');
      }

      if (data?.url) {
        console.log('PaymentProcessingTab - Redirecting to onboarding:', data.url);
        window.location.href = data.url;
      } else {
        throw new Error('No onboarding URL provided');
      }
    } catch (error: any) {
      console.error("PaymentProcessingTab - Complete onboarding error:", error);
      toast({
        title: "Onboarding Error",
        description: error.message || "Failed to complete onboarding. Please try again.",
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
    }).format(amount / 100 || 0);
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
              {stripeError ? (
                <Alert variant="destructive">
                  <AlertTitle>Error Loading Payment Data</AlertTitle>
                  <AlertDescription>
                    {stripeError.message || 'Failed to load payment overview. Please try again or contact support.'}
                  </AlertDescription>
                </Alert>
              ) : stripeLoading ? (
                <div className="text-center py-4 text-muted-foreground">
                  Loading payment overview...
                </div>
              ) : stripeData?.stripe_account_id && stripeData?.onboarding_completed ? (
                <div className="space-y-6">
                    <Alert className="bg-green-50 border-green-200">
                      <AlertTitle className="text-green-800">Your Stripe account is connected</AlertTitle>
                      <AlertDescription className="text-green-700">
                        You're ready to accept payments from parents and customers.
                        SparkMotion takes a 5% platform fee from each transaction.
                      </AlertDescription>
                    </Alert>
                  
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-lg">Total Revenue</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-2xl font-bold">{formatCurrency(payments?.reduce((sum, payment) => 
                            payment.status === 'paid' ? sum + (payment.amount_total || 0) : sum, 0) || 0)}</p>
                          <p className="text-sm text-muted-foreground">
                            After platform fees
                          </p>
                        </CardContent>
                      </Card>
                    
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-lg">Transactions</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-2xl font-bold">{payments?.length || 0}</p>
                      </CardContent>
                    </Card>
                    
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-lg">Pending</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-2xl font-bold">{payments?.filter(p => p.status === 'pending').length || 0}</p>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              ) : stripeData?.stripe_account_id && !stripeData?.onboarding_completed ? (
                <div className="space-y-6 py-4">
                  <Alert className="bg-yellow-50 border-yellow-200">
                    <AlertTitle className="text-yellow-800">Complete Stripe Onboarding</AlertTitle>
                    <AlertDescription className="text-yellow-700">
                      Your Stripe account has been created but you need to complete the onboarding process
                      to start accepting payments. This includes verifying your identity and business information.
                    </AlertDescription>
                  </Alert>
                  
                  <Button 
                    onClick={handleCompleteOnboarding}
                    disabled={isLoading}
                    className="flex items-center gap-2"
                  >
                    <CreditCard className="h-4 w-4" />
                    {isLoading ? "Loading..." : "Complete Onboarding"}
                  </Button>
                </div>
              ) : (
                <div className="space-y-6 py-4">
                  <Alert>
                    <AlertTitle>Connect your Stripe account</AlertTitle>
                    <AlertDescription>
                      To start accepting payments, you need to connect your Stripe account. 
                      This will allow you to process tuition payments, event fees, and other gym-related payments.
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
              {paymentsError ? (
                <Alert variant="destructive">
                  <AlertTitle>Error Loading Payment History</AlertTitle>
                  <AlertDescription>
                    {paymentsError.message || 'Failed to load payment history. Please try again or contact support.'}
                  </AlertDescription>
                </Alert>
              ) : !payments ? (
                <div className="text-center py-4 text-muted-foreground">
                  Loading payment history...
                </div>
              ) : payments.length > 0 ? (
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
                        <TableCell>{formatCurrency(payment.amount_total || 0)}</TableCell>
                        <TableCell>
                          <Badge className={getStatusBadgeColor(payment.status || 'unknown')}>
                            {(payment.status || 'unknown').charAt(0).toUpperCase() + (payment.status || 'unknown').slice(1)}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono text-xs">{payment.stripe_session_id || 'N/A'}</TableCell>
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
              {stripeError ? (
                <Alert variant="destructive">
                  <AlertTitle>Error Loading Payment Settings</AlertTitle>
                  <AlertDescription>
                    {stripeError.message || 'Failed to load payment settings. Please try again or contact support.'}
                  </AlertDescription>
                </Alert>
              ) : stripeLoading ? (
                <div className="text-center py-4 text-muted-foreground">
                  Loading payment settings...
                </div>
              ) : stripeData?.stripe_account_id && stripeData?.onboarding_completed ? (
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
              ) : stripeData?.stripe_account_id && !stripeData?.onboarding_completed ? (
                <div className="text-center py-6 space-y-4">
                  <Alert className="bg-yellow-50 border-yellow-200">
                    <AlertTitle className="text-yellow-800">Complete Stripe Onboarding</AlertTitle>
                    <AlertDescription className="text-yellow-700">
                      Complete your Stripe onboarding to manage payment settings and accept payments.
                    </AlertDescription>
                  </Alert>
                  <Button 
                    onClick={handleCompleteOnboarding}
                    disabled={isLoading}
                  >
                    {isLoading ? "Loading..." : "Complete Onboarding"}
                  </Button>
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
