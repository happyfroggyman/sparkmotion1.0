
import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, CreditCard } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useCart, CartItem, CartProvider } from "@/contexts/CartContext";

const CheckoutPageContent = () => {
  const { toast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { items, clearCart } = useCart();
  const [isProcessing, setIsProcessing] = useState(false);

  // Get cart items from location state or the CartContext
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  
  useEffect(() => {
    // Use items from CartContext if available, otherwise use from location state
    if (items.length > 0) {
      setCartItems(items);
    } else if (location.state?.cartItems?.length > 0) {
      setCartItems(location.state.cartItems);
    } else {
      setCartItems([]);
    }
  }, [items, location.state]);

  const totalAmount = cartItems.reduce((sum, item) => sum + (item.price || 0), 0);

  // Payment form state
  const [paymentInfo, setPaymentInfo] = useState({
    cardNumber: '',
    cardHolder: '',
    expiryDate: '',
    cvv: ''
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setPaymentInfo(prev => ({ ...prev, [name]: value }));
  };

  const handleGoBack = () => {
    navigate('/parent-portal');
  };

  const handleCheckout = async () => {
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
      // Check if we need to integrate with Stripe and process a real payment
      if (import.meta.env.VITE_USE_STRIPE === 'true') {
        // For Stripe checkout, determine the gymId from the first cart item
        // In a real app, cart items should be associated with a specific gym
        const gymId = profile.gym_id;
        
        if (!gymId) {
          throw new Error("No gym associated with this account");
        }

        const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-checkout-session`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`
          },
          body: JSON.stringify({
            cartItems,
            userId: profile.id,
            gymId: gymId
          })
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to create checkout session");
        }

        const { url } = await response.json();
        
        // Redirect to Stripe Checkout
        window.location.href = url;
        return;
      }

      // If not using Stripe, use the original enrollment logic
      for (const item of cartItems) {
        if (item.type === 'class') {
          // For classes - create enrollment record
          const { error: enrollmentError } = await supabase.from('enrollments').insert({
            student_id: profile.id, // In a real app, you would select a specific student
            class_id: item.id,
            gym_id: profile.gym_id,
            start_date: new Date().toISOString().split('T')[0]
          });

          if (enrollmentError) {
            throw new Error(`Error creating enrollment: ${enrollmentError.message}`);
          }
        } else if (item.type === 'event') {
          // For events - create registration records
          // First get event_instance_id from event_id
          const { data: eventInstances, error: instanceError } = await supabase
            .from('event_instances')
            .select('id')
            .eq('event_id', item.id)
            .limit(1);

          if (instanceError) {
            throw new Error(`Error fetching event instance: ${instanceError.message}`);
          }

          if (eventInstances && eventInstances.length > 0) {
            const { error: registrationError } = await supabase.from('event_registrations').insert({
              student_id: profile.id, // In a real app, you would select a specific student
              event_instance_id: eventInstances[0].id,
              registration_date: new Date().toISOString()
            });

            if (registrationError) {
              throw new Error(`Error creating registration: ${registrationError.message}`);
            }
          }
        }
      }

      // Show success message
      toast({
        title: "Payment successful!",
        description: `Your payment of $${totalAmount.toFixed(2)} has been processed successfully.`,
      });

      // Clear the cart after successful checkout
      clearCart();

      // Navigate back to parent portal
      setTimeout(() => {
        navigate('/parent-portal', { state: { checkoutSuccess: true } });
      }, 2000);
    } catch (error: any) {
      console.error("Checkout error:", error);
      toast({
        title: "Checkout failed",
        description: error.message || "There was a problem processing your payment. Please try again.",
        variant: "destructive"
      });
    } finally {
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
            <CardTitle>Payment Information</CardTitle>
            <CardDescription>Enter your payment details</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="cardHolder">Cardholder Name</Label>
                <Input 
                  id="cardHolder"
                  name="cardHolder"
                  placeholder="John Doe"
                  value={paymentInfo.cardHolder}
                  onChange={handleInputChange}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cardNumber">Card Number</Label>
                <Input 
                  id="cardNumber" 
                  name="cardNumber"
                  placeholder="4242 4242 4242 4242"
                  value={paymentInfo.cardNumber}
                  onChange={handleInputChange}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="expiryDate">Expiry Date</Label>
                  <Input 
                    id="expiryDate" 
                    name="expiryDate"
                    placeholder="MM/YY"
                    value={paymentInfo.expiryDate}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cvv">CVV</Label>
                  <Input 
                    id="cvv" 
                    name="cvv"
                    placeholder="123"
                    value={paymentInfo.cvv}
                    onChange={handleInputChange}
                  />
                </div>
              </div>
            </form>
          </CardContent>
          <CardFooter>
            <Button 
              onClick={handleCheckout} 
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
                  Pay ${totalAmount.toFixed(2)}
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
