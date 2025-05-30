
import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, CreditCard, AlertCircle, CheckCircle, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useCart, CartItem, CartProvider } from "@/contexts/CartContext";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const CheckoutPageContent = () => {
  const { toast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { profile } = useAuth();
  const { items, clearCart } = useCart();
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentCanceled, setPaymentCanceled] = useState(false);
  const [isInIframe, setIsInIframe] = useState(false);

  // Get cart items from location state or the CartContext
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  
  useEffect(() => {
    // Check if we're in an iframe
    setIsInIframe(window.self !== window.top);
    
    // Check for canceled payment
    if (searchParams.get('canceled') === 'true') {
      setPaymentCanceled(true);
      toast({
        title: "Payment canceled",
        description: "Your payment was canceled. You can try again when you're ready.",
        variant: "destructive"
      });
    }
    
    // Use items from CartContext if available, otherwise use from location state
    if (items.length > 0) {
      setCartItems(items);
    } else if (location.state?.cartItems?.length > 0) {
      setCartItems(location.state.cartItems);
    } else {
      setCartItems([]);
    }
  }, [items, location.state, searchParams, toast]);

  const totalAmount = cartItems.reduce((sum, item) => sum + (item.price || 0), 0);

  const handleGoBack = () => {
    navigate('/parent-portal');
  };

  const handleStripeCheckout = async () => {
    if (!profile?.id) {
      toast({
        title: "Authentication required",
        description: "Please log in to complete your purchase.",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);

    try {
      console.log("Starting checkout process with items:", cartItems);

      // Get the current session for authentication
      const { data: sessionData } = await supabase.auth.getSession();
      const sessionToken = sessionData.session?.access_token;

      if (!sessionToken) {
        throw new Error('Not authenticated');
      }

      // Call our Supabase Edge Function to create a Stripe checkout session
      const { data, error } = await supabase.functions.invoke('create-checkout', {
        body: { items: cartItems },
        headers: {
          Authorization: `Bearer ${sessionToken}`
        }
      });

      if (error) {
        console.error("Edge function error:", error);
        throw new Error(error.message || 'Failed to create checkout session');
      }
      
      if (!data?.url) {
        console.error("No checkout URL received:", data);
        throw new Error("No checkout URL received");
      }

      console.log("Checkout session created successfully, redirecting to:", data.url);

      // If we're in an iframe (like Lovable preview), open in new tab
      if (isInIframe) {
        console.log("Opening Stripe checkout in new tab due to iframe context");
        window.open(data.url, '_blank');
        
        toast({
          title: "Redirecting to payment",
          description: "Your payment page is opening in a new tab. Please complete your payment there.",
        });
      } else {
        // Normal redirect for standalone pages
        window.location.href = data.url;
      }
    } catch (error: any) {
      console.error("Checkout error:", error);
      toast({
        title: "Checkout failed",
        description: error.message || "There was a problem processing your payment. Please try again.",
        variant: "destructive"
      });
      setIsProcessing(false);
    }
  };

  if (cartItems.length === 0) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Checkout</CardTitle>
          <CardDescription>Your cart is empty</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-center py-6 text-muted-foreground">
            There are no items in your cart to checkout.
          </p>
        </CardContent>
        <CardFooter>
          <Button onClick={handleGoBack} className="w-full">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Return to Enrollment
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Button variant="outline" onClick={handleGoBack} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Enrollment
      </Button>

      {paymentCanceled && (
        <Alert variant="destructive" className="mb-4">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Payment Canceled</AlertTitle>
          <AlertDescription>
            Your previous payment attempt was canceled. You can try again when you're ready.
          </AlertDescription>
        </Alert>
      )}

      {isInIframe && (
        <Alert className="mb-4">
          <ExternalLink className="h-4 w-4" />
          <AlertTitle>Payment in New Tab</AlertTitle>
          <AlertDescription>
            Your payment will open in a new tab for security. Please allow pop-ups if prompted.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Order Summary</CardTitle>
            <CardDescription>Review your items before checkout</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-4">
              {cartItems.map((item, index) => (
                <li key={index} className="flex justify-between items-center border-b pb-3">
                  <div>
                    <p className="font-medium">{item.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {item.schedule || ''}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {item.type.charAt(0).toUpperCase() + item.type.slice(1)}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold">${item.price.toFixed(2)}</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-6 pt-4 border-t">
              <div className="flex justify-between items-center">
                <p className="font-semibold">Total</p>
                <p className="text-lg font-bold">${totalAmount.toFixed(2)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payment</CardTitle>
            <CardDescription>Complete your payment securely with Stripe</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="rounded-lg border p-4 bg-muted/50">
                <p className="text-sm text-muted-foreground mb-2">Secure Payment</p>
                <p className="text-sm">
                  You will be redirected to Stripe to complete your payment securely.
                  Your payment information is protected by Stripe's industry-leading security.
                </p>
              </div>
              
              <div className="flex items-center gap-2 rounded-lg border p-4">
                <CheckCircle className="h-4 w-4 text-green-500" />
                <p className="text-sm">Credit/Debit cards accepted</p>
              </div>

              {isInIframe && (
                <div className="flex items-center gap-2 rounded-lg border p-4 bg-blue-50">
                  <ExternalLink className="h-4 w-4 text-blue-500" />
                  <p className="text-sm">Payment will open in a new tab</p>
                </div>
              )}
            </div>
          </CardContent>
          <CardFooter>
            <Button 
              onClick={handleStripeCheckout} 
              className="w-full" 
              disabled={isProcessing}
            >
              {isProcessing ? (
                <>
                  <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-b-transparent"></div>
                  Processing...
                </>
              ) : (
                <>
                  <CreditCard className="mr-2 h-4 w-4" />
                  {isInIframe && <ExternalLink className="mr-2 h-4 w-4" />}
                  Pay ${totalAmount.toFixed(2)} with Stripe
                </>
              )}
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
};

const CheckoutPage = () => {
  return (
    <CartProvider>
      <CheckoutPageContent />
    </CartProvider>
  );
};

export default CheckoutPage;
