
import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Wallet, CreditCard, DollarSign, Receipt, Settings } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

export function PaymentProcessingTab() {
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const { toast } = useToast();
  const { user, profile } = useAuth();
  const queryClient = useQueryClient();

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

  // Fetch gym data including preferred processor
  const { data: gymData, refetch: refetchGym } = useQuery({
    queryKey: ['gym', profile?.gym_id],
    queryFn: async () => {
      if (!profile?.gym_id) return null;
      const { data, error } = await supabase
        .from('gyms')
        .select('id, name, preferred_processor')
        .eq('id', profile.gym_id)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!profile?.gym_id,
  });

  // Fetch PayPal account data
  const { data: paypalData, refetch: refetchPaypal, error: paypalError, isLoading: paypalLoading } = useQuery({
    queryKey: ['paypalConnection', profile?.gym_id],
    queryFn: async () => {
      console.log('PaymentProcessingTab - Starting PayPal query for gym_id:', profile?.gym_id);
      if (!profile?.gym_id) {
        console.warn('PaymentProcessingTab - No gym_id available for PayPal, returning null');
        return null;
      }
      
      console.log('PaymentProcessingTab - Executing PayPal Supabase query...');
      const { data, error } = await supabase
        .from('gym_paypal_accounts')
        .select('paypal_account_id, onboarding_completed, payouts_enabled, account_status')
        .eq('gym_id', profile.gym_id)
        .maybeSingle();
      
      if (error) {
        console.error('PaymentProcessingTab - PayPal connection query error:', error);
        throw error;
      }
      
      console.log('PaymentProcessingTab - PayPal query successful, data:', data);
      return data;
    },
    enabled: !!profile?.gym_id,
    retry: 2,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Fetch QuickBooks account data
  const { data: quickbooksData, refetch: refetchQuickbooks, error: quickbooksError, isLoading: quickbooksLoading } = useQuery({
    queryKey: ['quickbooksConnection', profile?.gym_id],
    queryFn: async () => {
      console.log('PaymentProcessingTab - Starting QuickBooks query for gym_id:', profile?.gym_id);
      if (!profile?.gym_id) {
        console.warn('PaymentProcessingTab - No gym_id available for QuickBooks, returning null');
        return null;
      }
      
      console.log('PaymentProcessingTab - Executing QuickBooks Supabase query...');
      const { data, error } = await supabase
        .from('gym_quickbooks_accounts')
        .select('quickbooks_account_id, onboarding_completed, payouts_enabled, account_status')
        .eq('gym_id', profile.gym_id)
        .maybeSingle();
      
      if (error) {
        console.error('PaymentProcessingTab - QuickBooks connection query error:', error);
        throw error;
      }
      
      console.log('PaymentProcessingTab - QuickBooks query successful, data:', data);
      return data;
    },
    enabled: !!profile?.gym_id,
    retry: 2,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Handle paypal error separately
  useEffect(() => {
    if (paypalError) {
      console.error('PayPal data query failed:', paypalError);
      toast({
        title: "Error",
        description: "Failed to load PayPal connection data. Please refresh the page.",
        variant: "destructive"
      });
    }
  }, [paypalError, toast]);

  // Handle quickbooks error separately
  useEffect(() => {
    if (quickbooksError) {
      console.error('QuickBooks data query failed:', quickbooksError);
      toast({
        title: "Error",
        description: "Failed to load QuickBooks connection data. Please refresh the page.",
        variant: "destructive"
      });
    }
  }, [quickbooksError, toast]);

  // Mutation to update preferred processor
  const updateProcessorMutation = useMutation({
    mutationFn: async (processor: string) => {
      if (!profile?.gym_id) throw new Error('No gym ID');
      const { error } = await supabase
        .from('gyms')
        .update({ preferred_processor: processor })
        .eq('id', profile.gym_id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['gym', profile?.gym_id] });
      toast({
        title: "Success",
        description: "Payment processor updated successfully",
      });
    },
    onError: (error: any) => {
      console.error('Payment processor update error:', error);
      
      let errorMessage = "Failed to update payment processor";
      
      // Check for specific constraint violations
      if (error.message?.includes('preferred_processor_check') || 
          error.code === '23514' || 
          error.message?.includes('check constraint')) {
        errorMessage = "Invalid processor selected. Please choose from Stripe, PayPal, or QuickBooks.";
      } else if (error.code === '23502') {
        errorMessage = "Payment processor cannot be empty.";
      } else if (error.code === '42P01') {
        errorMessage = "Database table not found. Please contact support.";
      } else if (error.message?.includes('JWT')) {
        errorMessage = "Authentication expired. Please refresh the page and try again.";
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  const handleProcessorChange = (processor: string) => {
    updateProcessorMutation.mutate(processor);
  };

  const handleRefreshStripeStatus = async () => {
    if (!profile?.gym_id) return;
    
    setIsLoading(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const sessionToken = sessionData.session?.access_token;

      if (!sessionToken) {
        throw new Error('Not authenticated - please log in again');
      }

      const { data, error } = await supabase.functions.invoke('refresh-stripe-account', {
        body: { gymId: profile.gym_id },
        headers: {
          Authorization: `Bearer ${sessionToken}`
        }
      });

      if (error) throw error;

      // Refetch the stripe data to update UI
      await refetchStripe();

      toast({
        title: "Status Updated",
        description: "Your Stripe account status has been refreshed.",
        variant: "default"
      });
    } catch (error: any) {
      console.error('Error refreshing Stripe status:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to refresh Stripe status",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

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
      
      // Refresh Stripe account status after successful onboarding
      handleRefreshStripeStatus();
    }
    
    // Check for paypal_success parameter in URL
    if (urlParams.get('paypal_success') === 'true') {
      toast({
        title: "Success!",
        description: "Your PayPal account has been connected successfully.",
        variant: "default"
      });
      // Remove the parameter from URL
      const newUrl = window.location.pathname + '?tab=payment';
      window.history.replaceState({}, document.title, newUrl);
      refetchPaypal(); // Refresh connection status
    }

    // Check for quickbooks_success parameter in URL
    if (urlParams.get('quickbooks_success') === 'true') {
      toast({
        title: "Success!",
        description: "Your QuickBooks account has been connected successfully.",
        variant: "default"
      });
      // Remove the parameter from URL
      const newUrl = window.location.pathname + '?tab=payment';
      window.history.replaceState({}, document.title, newUrl);
      refetchQuickbooks(); // Refresh connection status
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
          type: "express"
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

  const handleConnectQuickbooks = async () => {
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

      console.log('PaymentProcessingTab - Starting QuickBooks connection for gym:', profile.gym_id);
      console.log('PaymentProcessingTab - User info:', { userId: user?.id, email: user?.email });

      const requestBody = { 
        gymId: profile.gym_id
      };
      console.log('PaymentProcessingTab - QuickBooks Request body:', requestBody);

      const { data, error } = await supabase.functions.invoke('onboard-gym-quickbooks', {
        body: requestBody,
        headers: {
          Authorization: `Bearer ${sessionToken}`
        }
      });
      
      console.log('PaymentProcessingTab - QuickBooks Edge function response:', { data, error });
      
      if (error) {
        console.error('PaymentProcessingTab - QuickBooks Edge function error details:', {
          message: error.message,
          name: error.name,
          stack: error.stack,
          context: error.context
        });
        
        // Handle specific error types
        let errorMessage = 'Failed to connect to QuickBooks';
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
        console.error('PaymentProcessingTab - QuickBooks Server returned error:', data.error);
        throw new Error(`QuickBooks server error: ${data.error}`);
      }
      
      if (data && data.url) {
        console.log('PaymentProcessingTab - Success! Redirecting to QuickBooks onboarding:', data.url);
        // Open in same window to maintain session
        window.location.href = data.url;
      } else {
        console.error('PaymentProcessingTab - Invalid QuickBooks response structure:', data);
        throw new Error('Invalid response from server - no QuickBooks onboarding URL provided');
      }
    } catch (error: any) {
      console.error("PaymentProcessingTab - Comprehensive QuickBooks error details:", {
        message: error.message,
        name: error.name,
        stack: error.stack,
        cause: error.cause,
        gymId: profile?.gym_id,
        userId: user?.id
      });
      
      let displayMessage = "Failed to connect to QuickBooks.";
      if (error.message) {
        displayMessage = error.message;
      }
      
      // Add more specific error messages based on common issues
      if (error.message?.includes('QB_CLIENT_ID')) {
        displayMessage = "QuickBooks is not configured. Please contact support.";
      } else if (error.message?.includes('No user found')) {
        displayMessage = "User not found for this gym. Please contact support.";
      } else if (error.message?.includes('permission')) {
        displayMessage = "You don't have permission to connect QuickBooks for this gym.";
      } else if (error.message?.includes('Authentication error')) {
        displayMessage = "Authentication failed. Please log out and log back in.";
      } else if (error.message?.includes('Server error')) {
        displayMessage = "Server error occurred. Please check the edge function logs.";
      }
      
      toast({
        title: "QuickBooks Connection Error",
        description: displayMessage,
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };
  const handleConnectPaypal = async () => {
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

      console.log('PaymentProcessingTab - Starting PayPal connection for gym:', profile.gym_id);
      console.log('PaymentProcessingTab - User info:', { userId: user?.id, email: user?.email });

      const requestBody = { 
        gymId: profile.gym_id
      };
      console.log('PaymentProcessingTab - PayPal Request body:', requestBody);

      const { data, error } = await supabase.functions.invoke('onboard-gym-paypal', {
        body: requestBody,
        headers: {
          Authorization: `Bearer ${sessionToken}`
        }
      });
      
      console.log('PaymentProcessingTab - PayPal Edge function response:', { data, error });
      
      if (error) {
        console.error('PaymentProcessingTab - PayPal Edge function error details:', {
          message: error.message,
          name: error.name,
          stack: error.stack,
          context: error.context
        });
        
        // Handle specific error types
        let errorMessage = 'Failed to connect to PayPal';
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
        console.error('PaymentProcessingTab - PayPal Server returned error:', data.error);
        throw new Error(`PayPal server error: ${data.error}`);
      }
      
      if (data && data.url) {
        console.log('PaymentProcessingTab - Success! Redirecting to PayPal onboarding:', data.url);
        // Open in same window to maintain session
        window.location.href = data.url;
      } else {
        console.error('PaymentProcessingTab - Invalid PayPal response structure:', data);
        throw new Error('Invalid response from server - no PayPal onboarding URL provided');
      }
    } catch (error: any) {
      console.error("PaymentProcessingTab - Comprehensive PayPal error details:", {
        message: error.message,
        name: error.name,
        stack: error.stack,
        cause: error.cause,
        gymId: profile?.gym_id,
        userId: user?.id
      });
      
      let displayMessage = "Failed to connect to PayPal.";
      if (error.message) {
        displayMessage = error.message;
      }
      
      // Add more specific error messages based on common issues
      if (error.message?.includes('PAYPAL_CLIENT_ID')) {
        displayMessage = "PayPal is not configured. Please contact support.";
      } else if (error.message?.includes('No user found')) {
        displayMessage = "User not found for this gym. Please contact support.";
      } else if (error.message?.includes('permission')) {
        displayMessage = "You don't have permission to connect PayPal for this gym.";
      } else if (error.message?.includes('Authentication error')) {
        displayMessage = "Authentication failed. Please log out and log back in.";
      } else if (error.message?.includes('Server error')) {
        displayMessage = "Server error occurred. Please check the edge function logs.";
      }
      
      toast({
        title: "PayPal Connection Error",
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
              {/* Current Processor Status */}
              <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                <div className="flex items-center gap-3">
                  {gymData?.preferred_processor === 'paypal' ? (
                    <Wallet className="h-5 w-5 text-blue-600" />
                  ) : gymData?.preferred_processor === 'quickbooks' ? (
                    <Receipt className="h-5 w-5 text-green-600" />
                  ) : (
                    <CreditCard className="h-5 w-5 text-purple-600" />
                  )}
                  <div>
                    <h3 className="font-medium">Current Payment Processor</h3>
                    <p className="text-sm text-muted-foreground">
                      {gymData?.preferred_processor === 'paypal' ? 'PayPal' : 
                       gymData?.preferred_processor === 'quickbooks' ? 'QuickBooks' : 
                       'Stripe'}
                    </p>
                  </div>
                </div>
                <Badge variant="outline">
                  {gymData?.preferred_processor === 'paypal' ? 'PayPal' : 
                   gymData?.preferred_processor === 'quickbooks' ? 'QuickBooks' : 
                   'Stripe'}
                </Badge>
              </div>

              {/* Processor-specific Overview */}
              {gymData?.preferred_processor === 'stripe' ? (
                <>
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
                      
                      <div className="flex gap-3">
                        <Button 
                          onClick={handleCompleteOnboarding}
                          disabled={isLoading}
                          className="flex items-center gap-2"
                        >
                          <CreditCard className="h-4 w-4" />
                          {isLoading ? "Loading..." : "Complete Onboarding"}
                        </Button>
                        
                        <Button 
                          onClick={handleRefreshStripeStatus}
                          disabled={isLoading}
                          variant="outline"
                          className="flex items-center gap-2"
                        >
                          <Settings className="h-4 w-4" />
                          {isLoading ? "Refreshing..." : "Refresh Status"}
                        </Button>
                      </div>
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
                </>
              ) : gymData?.preferred_processor === 'paypal' ? (
                /* PayPal Overview */
                <div className="space-y-6">
                  <Alert className="bg-blue-50 border-blue-200">
                    <AlertTitle className="text-blue-800">PayPal is your selected processor</AlertTitle>
                    <AlertDescription className="text-blue-700">
                      You're ready to accept PayPal payments from parents and customers.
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
              ) : (
                /* QuickBooks Overview */
                <div className="space-y-6">
                  <Alert className="bg-green-50 border-green-200">
                    <AlertTitle className="text-green-800">QuickBooks is your selected processor</AlertTitle>
                    <AlertDescription className="text-green-700">
                      You're ready to accept QuickBooks payments from parents and customers.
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
                <Settings className="h-5 w-5" />
                Payment Settings
              </CardTitle>
              <CardDescription>
                Configure your payment processing settings and choose your preferred processor
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Payment Processor Selection */}
              <div className="space-y-4">
                <div>
                  <h3 className="font-medium mb-3">Payment Processor</h3>
                  <div className="flex items-center gap-3">
                    <Select
                      value={gymData?.preferred_processor || 'stripe'}
                      onValueChange={handleProcessorChange}
                      disabled={updateProcessorMutation.isPending}
                    >
                      <SelectTrigger className="w-48">
                        <SelectValue placeholder="Select processor" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="stripe">
                          <div className="flex items-center gap-2">
                            <CreditCard className="h-4 w-4" />
                            Stripe
                          </div>
                        </SelectItem>
                        <SelectItem value="paypal">
                          <div className="flex items-center gap-2">
                            <Wallet className="h-4 w-4" />
                            PayPal
                          </div>
                        </SelectItem>
                        <SelectItem value="quickbooks">
                          <div className="flex items-center gap-2">
                            <Receipt className="h-4 w-4" />
                            QuickBooks
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    {updateProcessorMutation.isPending && (
                      <div className="text-sm text-muted-foreground">Updating...</div>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-2">
                    Choose your preferred payment processor for handling transactions
                  </p>
                </div>
              </div>

              {/* Processor-specific settings */}
              {gymData?.preferred_processor === 'stripe' ? (
                <>
                  {stripeError ? (
                    <Alert variant="destructive">
                      <AlertTitle>Error Loading Stripe Settings</AlertTitle>
                      <AlertDescription>
                        {stripeError.message || 'Failed to load Stripe settings. Please try again or contact support.'}
                      </AlertDescription>
                    </Alert>
                  ) : stripeLoading ? (
                    <div className="text-center py-4 text-muted-foreground">
                      Loading Stripe settings...
                    </div>
                  ) : stripeData?.stripe_account_id && stripeData?.onboarding_completed ? (
                    <div className="space-y-4">
                      <div className="bg-green-50 p-4 rounded-md border border-green-200">
                        <h3 className="font-medium mb-1 text-green-800">Stripe Account Status</h3>
                        <p className="text-green-700 flex items-center gap-1">
                          <span className="inline-block w-2 h-2 rounded-full bg-green-600"></span>
                          Connected & Ready
                        </p>
                      </div>
                      
                      <div>
                        <h3 className="font-medium mb-2">Payment Methods</h3>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between p-3 border rounded-md">
                            <div>
                              <p className="font-medium">Credit & Debit Cards</p>
                              <p className="text-sm text-muted-foreground">Visa, Mastercard, Amex, Discover</p>
                            </div>
                            <Badge className="bg-green-100 text-green-800">Active</Badge>
                          </div>
                          
                          <div className="flex items-center justify-between p-3 border rounded-md">
                            <div>
                              <p className="font-medium">Digital Wallets</p>
                              <p className="text-sm text-muted-foreground">Apple Pay, Google Pay, Link</p>
                            </div>
                            <Badge className="bg-green-100 text-green-800">Active</Badge>
                          </div>
                        </div>
                      </div>
                      
                      <div>
                        <h3 className="font-medium mb-2">Account Management</h3>
                        <p className="text-sm text-muted-foreground mb-3">
                          Manage payouts, view detailed analytics, and configure advanced settings in your Stripe Dashboard.
                        </p>
                        <Button 
                          variant="outline" 
                          onClick={() => window.open('https://dashboard.stripe.com/', '_blank')}
                        >
                          Open Stripe Dashboard
                        </Button>
                      </div>
                    </div>
                  ) : stripeData?.stripe_account_id && !stripeData?.onboarding_completed ? (
                    <div className="space-y-4">
                      <Alert className="bg-yellow-50 border-yellow-200">
                        <AlertTitle className="text-yellow-800">Complete Stripe Setup</AlertTitle>
                        <AlertDescription className="text-yellow-700">
                          Your Stripe account needs to complete the onboarding process before you can accept payments.
                        </AlertDescription>
                      </Alert>
                      <Button 
                        onClick={handleCompleteOnboarding}
                        disabled={isLoading}
                        className="flex items-center gap-2"
                      >
                        <CreditCard className="h-4 w-4" />
                        {isLoading ? "Loading..." : "Complete Setup"}
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <Alert>
                        <AlertTitle>Connect Stripe Account</AlertTitle>
                        <AlertDescription>
                          Connect your Stripe account to start accepting credit card payments, digital wallets, and more.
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
                </>
              ) : gymData?.preferred_processor === 'paypal' ? (
                <div className="space-y-4">
                  {paypalError ? (
                    <Alert variant="destructive">
                      <AlertTitle>Error Loading PayPal Settings</AlertTitle>
                      <AlertDescription>
                        {paypalError.message || 'Failed to load PayPal settings. Please try again or contact support.'}
                      </AlertDescription>
                    </Alert>
                  ) : paypalLoading ? (
                    <div className="text-center py-4 text-muted-foreground">
                      Loading PayPal settings...
                    </div>
                  ) : paypalData?.paypal_account_id && paypalData?.onboarding_completed ? (
                    <div className="space-y-4">
                      <div className="bg-blue-50 p-4 rounded-md border border-blue-200">
                        <h3 className="font-medium mb-1 text-blue-800">PayPal Account Status</h3>
                        <p className="text-blue-700 flex items-center gap-1">
                          <span className="inline-block w-2 h-2 rounded-full bg-blue-600"></span>
                          Connected & Ready
                        </p>
                      </div>
                      
                      <div>
                        <h3 className="font-medium mb-2">PayPal Features</h3>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between p-3 border rounded-md">
                            <div>
                              <p className="font-medium">PayPal Payments</p>
                              <p className="text-sm text-muted-foreground">Accept payments via PayPal accounts</p>
                            </div>
                            <Badge className="bg-blue-100 text-blue-800">Active</Badge>
                          </div>
                          
                          <div className="flex items-center justify-between p-3 border rounded-md">
                            <div>
                              <p className="font-medium">PayPal Credit</p>
                              <p className="text-sm text-muted-foreground">Allow customers to pay later options</p>
                            </div>
                            <Badge className="bg-blue-100 text-blue-800">Active</Badge>
                          </div>
                        </div>
                      </div>
                      
                      <div>
                        <h3 className="font-medium mb-2">Account Management</h3>
                        <p className="text-sm text-muted-foreground mb-3">
                          Manage payouts, view detailed analytics, and configure advanced settings in your PayPal Business Dashboard.
                        </p>
                        <Button 
                          variant="outline" 
                          onClick={() => window.open('https://www.paypal.com/businessmanage/overview', '_blank')}
                        >
                          Open PayPal Dashboard
                        </Button>
                      </div>
                    </div>
                  ) : paypalData?.paypal_account_id && !paypalData?.onboarding_completed ? (
                    <div className="space-y-4">
                      <Alert className="bg-yellow-50 border-yellow-200">
                        <AlertTitle className="text-yellow-800">Complete PayPal Setup</AlertTitle>
                        <AlertDescription className="text-yellow-700">
                          Your PayPal account needs to complete the onboarding process before you can accept payments.
                        </AlertDescription>
                      </Alert>
                      <Button 
                        onClick={handleConnectPaypal}
                        disabled={isLoading}
                        className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700"
                      >
                        <Wallet className="h-4 w-4" />
                        {isLoading ? "Loading..." : "Complete Setup"}
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <Alert>
                        <AlertTitle>Connect PayPal Account</AlertTitle>
                        <AlertDescription>
                          Connect your PayPal business account to start accepting PayPal payments, PayPal Credit, and more.
                        </AlertDescription>
                      </Alert>
                      <Button 
                        onClick={handleConnectPaypal}
                        disabled={isLoading}
                        className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700"
                      >
                        <Wallet className="h-4 w-4" />
                        {isLoading ? "Connecting..." : "Connect PayPal"}
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                /* QuickBooks Settings */
                <div className="space-y-4">
                  {quickbooksError ? (
                    <Alert variant="destructive">
                      <AlertTitle>Error Loading QuickBooks Settings</AlertTitle>
                      <AlertDescription>
                        {quickbooksError.message || 'Failed to load QuickBooks settings. Please try again or contact support.'}
                      </AlertDescription>
                    </Alert>
                  ) : quickbooksLoading ? (
                    <div className="text-center py-4 text-muted-foreground">
                      Loading QuickBooks settings...
                    </div>
                  ) : quickbooksData?.quickbooks_account_id && quickbooksData?.onboarding_completed ? (
                    <div className="space-y-4">
                      <div className="bg-green-50 p-4 rounded-md border border-green-200">
                        <h3 className="font-medium mb-1 text-green-800">QuickBooks Account Status</h3>
                        <p className="text-green-700 flex items-center gap-1">
                          <span className="inline-block w-2 h-2 rounded-full bg-green-600"></span>
                          Connected & Ready
                        </p>
                      </div>
                      
                      <div>
                        <h3 className="font-medium mb-2">QuickBooks Features</h3>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between p-3 border rounded-md">
                            <div>
                              <p className="font-medium">QuickBooks Payments</p>
                              <p className="text-sm text-muted-foreground">Accept credit cards and ACH payments</p>
                            </div>
                            <Badge className="bg-green-100 text-green-800">Active</Badge>
                          </div>
                          
                          <div className="flex items-center justify-between p-3 border rounded-md">
                            <div>
                              <p className="font-medium">Accounting Integration</p>
                              <p className="text-sm text-muted-foreground">Automatic transaction sync with QuickBooks</p>
                            </div>
                            <Badge className="bg-green-100 text-green-800">Active</Badge>
                          </div>
                        </div>
                      </div>
                      
                      <div>
                        <h3 className="font-medium mb-2">Account Management</h3>
                        <p className="text-sm text-muted-foreground mb-3">
                          Manage payments, view detailed reports, and configure settings in your QuickBooks Dashboard.
                        </p>
                        <Button 
                          variant="outline" 
                          onClick={() => window.open('https://qbo.intuit.com/', '_blank')}
                        >
                          Open QuickBooks Dashboard
                        </Button>
                      </div>
                    </div>
                  ) : quickbooksData?.quickbooks_account_id && !quickbooksData?.onboarding_completed ? (
                    <div className="space-y-4">
                      <Alert className="bg-yellow-50 border-yellow-200">
                        <AlertTitle className="text-yellow-800">Complete QuickBooks Setup</AlertTitle>
                        <AlertDescription className="text-yellow-700">
                          Your QuickBooks account needs to complete the onboarding process before you can accept payments.
                        </AlertDescription>
                      </Alert>
                      <Button 
                        onClick={handleConnectQuickbooks}
                        disabled={isLoading}
                        className="flex items-center gap-2 bg-green-600 hover:bg-green-700"
                      >
                        <Receipt className="h-4 w-4" />
                        {isLoading ? "Loading..." : "Complete Setup"}
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <Alert>
                        <AlertTitle>Connect QuickBooks Account</AlertTitle>
                        <AlertDescription>
                          Connect your QuickBooks account to start accepting payments and sync transactions automatically.
                        </AlertDescription>
                      </Alert>
                      <Button 
                        onClick={handleConnectQuickbooks}
                        disabled={isLoading}
                        className="flex items-center gap-2 bg-green-600 hover:bg-green-700"
                      >
                        <Receipt className="h-4 w-4" />
                        {isLoading ? "Connecting..." : "Connect QuickBooks"}
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {/* Platform Fee Notice */}
              <div className="bg-gray-50 p-4 rounded-md">
                <h3 className="font-medium mb-1">Platform Fees</h3>
                <p className="text-sm text-muted-foreground">
                  SparkMotion charges a 5% platform fee on all transactions, regardless of the payment processor selected. 
                  Additional processor fees may apply based on your chosen payment method.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
