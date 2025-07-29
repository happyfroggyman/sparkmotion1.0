import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { CreditCard, AlertTriangle, CheckCircle, DollarSign } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface GymStripeStatus {
  hasStripeAccount: boolean;
  onboardingCompleted: boolean;
  payoutsEnabled: boolean;
}

export function EnhancedPaymentForm() {
  const [amount, setAmount] = useState("50.00");
  const [isLoading, setIsLoading] = useState(false);
  const [gymStripeStatus, setGymStripeStatus] = useState<GymStripeStatus | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(true);
  const { toast } = useToast();
  const { user, profile } = useAuth();

  useEffect(() => {
    checkGymStripeStatus();
  }, [profile?.gym_id]);

  const checkGymStripeStatus = async () => {
    if (!profile?.gym_id) {
      setCheckingStatus(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('gym_stripe_accounts')
        .select('stripe_account_id, onboarding_completed, payouts_enabled')
        .eq('gym_id', profile.gym_id)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      setGymStripeStatus({
        hasStripeAccount: !!data?.stripe_account_id,
        onboardingCompleted: !!data?.onboarding_completed,
        payoutsEnabled: !!data?.payouts_enabled,
      });
    } catch (error: any) {
      console.error("Error checking gym Stripe status:", error.message);
      setGymStripeStatus({
        hasStripeAccount: false,
        onboardingCompleted: false,
        payoutsEnabled: false,
      });
    } finally {
      setCheckingStatus(false);
    }
  };

  const handlePayment = async () => {
    if (!profile?.gym_id) {
      toast({
        title: "Error",
        description: "Gym information not found",
        variant: "destructive"
      });
      return;
    }

    if (!gymStripeStatus?.hasStripeAccount || !gymStripeStatus?.onboardingCompleted) {
      toast({
        title: "Payment Not Available",
        description: "This gym hasn't completed their payment setup yet. Please contact the gym to enable online payments.",
        variant: "destructive"
      });
      return;
    }

    const paymentAmount = parseFloat(amount);
    if (isNaN(paymentAmount) || paymentAmount <= 0) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid payment amount",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);
    try {
      // Get session token
      const { data: sessionData } = await supabase.auth.getSession();
      const sessionToken = sessionData.session?.access_token;

      if (!sessionToken) {
        throw new Error('Not authenticated');
      }

      // Create payment intent using the gym-specific payment function
      const { data, error } = await supabase.functions.invoke('create-gym-payment-intent', {
        body: JSON.stringify({
          amount: paymentAmount,
          gymId: profile.gym_id,
          description: `Tuition/Fee payment - $${amount}`,
          platformFeePercent: 2.9, // SparkMotion platform fee
        }),
        headers: {
          Authorization: `Bearer ${sessionToken}`
        }
      });

      if (error) {
        throw new Error(error.message || 'Failed to create payment intent');
      }

      // For now, we'll show success message. In a real implementation,
      // you would use Stripe Elements to handle the payment confirmation
      toast({
        title: "Payment Intent Created",
        description: `Payment of $${amount} is ready for processing. Integration with Stripe Elements required for completion.`,
        variant: "default"
      });

      console.log("Payment intent details:", data);
    } catch (error: any) {
      console.error("Payment error:", error);
      toast({
        title: "Payment Failed",
        description: error.message || "Failed to process payment",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const validateAmount = (value: string) => {
    const num = parseFloat(value);
    return !isNaN(num) && num >= 0 ? value : "0.00";
  };

  if (checkingStatus) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Enhanced Payment Processing
          </CardTitle>
          <CardDescription>Checking payment availability...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
              <p className="mt-2 text-sm text-muted-foreground">Loading payment status...</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CreditCard className="h-5 w-5" />
          Enhanced Payment Processing
        </CardTitle>
        <CardDescription>
          Pay tuition fees and other charges directly to your gym with SparkMotion's integrated payment system
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Payment Status Indicator */}
        <div className="space-y-3">
          <h4 className="font-medium">Payment System Status</h4>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm">Stripe Account Connected</span>
              {gymStripeStatus?.hasStripeAccount ? (
                <Badge className="bg-green-100 text-green-800">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Yes
                </Badge>
              ) : (
                <Badge className="bg-red-100 text-red-800">
                  <AlertTriangle className="h-3 w-3 mr-1" />
                  No
                </Badge>
              )}
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-sm">Onboarding Completed</span>
              {gymStripeStatus?.onboardingCompleted ? (
                <Badge className="bg-green-100 text-green-800">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Yes
                </Badge>
              ) : (
                <Badge className="bg-yellow-100 text-yellow-800">
                  <AlertTriangle className="h-3 w-3 mr-1" />
                  Pending
                </Badge>
              )}
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-sm">Payouts Enabled</span>
              {gymStripeStatus?.payoutsEnabled ? (
                <Badge className="bg-green-100 text-green-800">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Yes
                </Badge>
              ) : (
                <Badge className="bg-gray-100 text-gray-800">
                  Pending
                </Badge>
              )}
            </div>
          </div>
        </div>

        {/* Payment availability alert */}
        {(!gymStripeStatus?.hasStripeAccount || !gymStripeStatus?.onboardingCompleted) ? (
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Online payments are not yet available for this gym. Please contact your gym to complete their payment setup, 
              or use alternative payment methods they provide.
            </AlertDescription>
          </Alert>
        ) : (
          <Alert className="bg-green-50 border-green-200">
            <CheckCircle className="h-4 w-4" />
            <AlertDescription className="text-green-700">
              Online payments are available! You can securely pay tuition fees and other charges.
            </AlertDescription>
          </Alert>
        )}

        {/* Payment Form */}
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="payment-amount">Payment Amount</Label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="payment-amount"
                placeholder="0.00"
                className="pl-10"
                value={amount}
                onChange={(e) => setAmount(validateAmount(e.target.value))}
                disabled={!gymStripeStatus?.hasStripeAccount || !gymStripeStatus?.onboardingCompleted}
              />
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-sm font-medium">Payment Breakdown</h4>
            <div className="text-xs text-muted-foreground space-y-1">
              <div className="flex justify-between">
                <span>Amount to Gym:</span>
                <span>${(parseFloat(amount || "0") * 0.971).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>SparkMotion Platform Fee (2.9%):</span>
                <span>${(parseFloat(amount || "0") * 0.029).toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-medium border-t pt-1">
                <span>Total:</span>
                <span>${parseFloat(amount || "0").toFixed(2)}</span>
              </div>
            </div>
          </div>

          <Button 
            onClick={handlePayment}
            disabled={
              isLoading || 
              !gymStripeStatus?.hasStripeAccount || 
              !gymStripeStatus?.onboardingCompleted ||
              parseFloat(amount) <= 0
            }
            className="w-full"
          >
            {isLoading ? "Processing..." : `Pay $${amount}`}
          </Button>

          <p className="text-xs text-muted-foreground text-center">
            Payments are processed securely through Stripe. The gym receives funds directly to their account.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}