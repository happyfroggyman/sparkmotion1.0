import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, useSearchParams, useParams } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, CreditCard, AlertCircle, CheckCircle, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useCart, CartItem } from "@/contexts/CartContext";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQueryClient } from "@tanstack/react-query";
import { isMobileApp } from "@/utils/mobileDetection";

interface Student {
  id: string;
  first_name: string;
  last_name: string;
}

const CheckoutPage = () => {
  const { toast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { gymSlug } = useParams<{ gymSlug?: string }>();
  const { profile } = useAuth();
  const { items, clearCart } = useCart();
  const queryClient = useQueryClient();

  // Helper function to get the correct redirect path based on context
  const getRedirectPath = (tab?: string) => {
    const isPortalSubdomain = window.location.hostname.startsWith('portal.');
    const basePath = isPortalSubdomain && gymSlug ? `/${gymSlug}` : '/parent-portal';
    return tab ? `${basePath}?tab=${tab}` : basePath;
  };
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentCanceled, setPaymentCanceled] = useState(false);
  const [isInIframe, setIsInIframe] = useState(false);
  const [students, setStudents] = useState<Student[]>([]);
  const [studentsLoading, setStudentsLoading] = useState(true);
  const [selectedStudents, setSelectedStudents] = useState<{ [itemId: string]: string }>({});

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
    
    // Check for successful payment
    const isSuccess = searchParams.get('success') === 'true';
    const sessionId = searchParams.get('session_id');
    
    if (isSuccess && sessionId) {
      handlePaymentSuccess();
    } else if (isSuccess && !sessionId) {
      console.error('Payment success detected but no session ID found');
      toast({
        title: "Payment Successful",
        description: "Payment completed but enrollment status unclear. Please check your enrollments.",
        variant: "default"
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
  }, [items, location.state, searchParams, toast, clearCart, navigate]);

  // Fetch the parent's children
  useEffect(() => {
    const fetchStudents = async () => {
      if (!profile?.id) return;
      setStudentsLoading(true);
      try {
        const { data, error } = await supabase
          .from('students')
          .select('id, first_name, last_name')
          .eq('parent_id', profile.id);

        if (error) throw error;

        setStudents(data || []);
        console.log("Fetched students:", data);
      } catch (err: any) {
        console.error("Error fetching students:", err);
        toast({
          title: "Error",
          description: "Failed to load children. Please try again.",
          variant: "destructive"
        });
      } finally {
        setStudentsLoading(false);
      }
    };

    fetchStudents();
  }, [profile?.id, toast]);

  // Debug cart state changes
  useEffect(() => {
    console.log("Current cart items:", cartItems);
  }, [cartItems]);

  const handlePaymentSuccess = async () => {
    console.log('Payment success detected, processing enrollment...');
    
    try {
      const sessionId = searchParams.get('session_id');
      if (!sessionId) {
        console.error('No session ID found in URL parameters');
        throw new Error('No session ID found');
      }

      // Check if this session has already been processed
      const processedKey = `enrollment_processed_${sessionId}`;
      if (sessionStorage.getItem(processedKey)) {
        console.log('Enrollment already processed for session:', sessionId);
        return;
      }

      console.log('Processing successful payment for session:', sessionId);

      // Call secure edge function to create enrollments for this session
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) {
        console.error('Error getting session for edge function call:', sessionError);
        throw new Error('Authentication issue while finalizing enrollment. Please sign in again.');
      }
      const accessToken = sessionData?.session?.access_token;

      const { data: enrollmentResult, error: enrollmentError } = await supabase.functions.invoke('create-enrollment', {
        body: { session_id: sessionId },
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
      });

      if (enrollmentError) {
        console.error('Edge function create-enrollment error:', enrollmentError);
        throw new Error(enrollmentError.message || 'Failed to finalize enrollment after payment');
      }

      console.log('Enrollments created via edge function:', enrollmentResult);

      // Mark this session as processed
      sessionStorage.setItem(processedKey, 'true');

      // Invalidate enrollment cache with the correct query key pattern
      queryClient.invalidateQueries({ queryKey: ['enrollments'] });
      
      // Also invalidate profile-specific queries
      if (profile?.id) {
        queryClient.invalidateQueries({ queryKey: ['enrollments', profile.id] });
      }
      
      console.log('Cache invalidated, clearing cart');
      
      // Clear cart after successful payment and enrollment
      clearCart();
      
      toast({
        title: "Payment & Enrollment Successful!",
        description: "Your payment has been processed and enrollment is complete. Redirecting to parent portal...",
      });
      
      // Redirect to parent portal Family tab after short delay and clear URL parameters
      setTimeout(() => {
        navigate(getRedirectPath('family'), { replace: true });
      }, 3000);

    } catch (error: any) {
      console.error('Error processing enrollment after payment:', error);
      toast({
        title: "Payment Successful, Enrollment Issue",
        description: `Your payment was processed but there was an issue with enrollment: ${error.message}. Please contact support.`,
        variant: "destructive"
      });
      
      // Still redirect but with different message
      setTimeout(() => {
        navigate(getRedirectPath('family'), { replace: true });
      }, 5000);
    }
  };

  const totalAmount = cartItems.reduce((sum, item) => sum + (item.price || 0), 0);

  const handleGoBack = () => {
    navigate(getRedirectPath());
  };

  const handleStudentChange = (itemId: string, studentId: string) => {
    console.log("Select onValueChange triggered:", { itemId, value: studentId });
    console.log("handleStudentChange called:", { itemId, studentId });
    
    setSelectedStudents(prev => {
      const updated = {
        ...prev,
        [itemId]: studentId
      };
      console.log("Updated selectedStudents:", updated);
      return updated;
    });
    
    console.log("Student selection updated for item:", itemId, "to student:", studentId);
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

    // Validate that a student is selected for each class
    for (const item of cartItems) {
      if (item.type === 'class' && !selectedStudents[item.id]) {
        toast({
          title: "Student selection required",
          description: `Please select a child to enroll in ${item.name}`,
          variant: "destructive"
        });
        return;
      }
    }

    setIsProcessing(true);

    try {
      console.log("Starting checkout process with items:", cartItems);
      console.log("Selected students:", selectedStudents);

      // Refresh the session to ensure we have a valid token
      console.log("Refreshing session to get valid token...");
      const { data: sessionData, error: sessionError } = await supabase.auth.refreshSession();
      if (sessionError || !sessionData?.session) {
        console.error("Failed to refresh session:", sessionError);
        throw new Error("Session expired. Please log in again.");
      }
      
      const sessionToken = sessionData.session.access_token;
      console.log("Session refreshed successfully, token length:", sessionToken.length);

      // Prepare items with selected students
      const itemsWithStudents = cartItems.map(item => ({
        id: item.id,
        type: item.type,
        name: item.name,
        price: item.price,
        studentId: item.type === 'class' ? selectedStudents[item.id] : undefined,
        gym_id: item.gym_id
      }));

      console.log("Items with students for checkout:", itemsWithStudents);

      // Call our Supabase Edge Function to create a Stripe checkout session
      const { data, error } = await supabase.functions.invoke('create-checkout', {
        body: { 
          items: itemsWithStudents,
          is_mobile: isMobileApp()
        },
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
      
      // Handle session expiration specifically
      if (error.message.includes("Session expired")) {
        await supabase.auth.signOut();
        navigate('/parent/auth');
        toast({
          title: "Session Expired",
          description: "Your session has expired. Please log in again.",
          variant: "destructive"
        });
      } else {
        toast({
          title: "Checkout failed",
          description: error.message || "There was a problem processing your payment. Please try again.",
          variant: "destructive"
        });
      }
      setIsProcessing(false);
    }
  };

  if (studentsLoading) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Checkout</CardTitle>
          <CardDescription>Loading children...</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-center py-6 text-muted-foreground">
            Loading your children...
          </p>
        </CardContent>
      </Card>
    );
  }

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
            <CardDescription>Review your items and select children for enrollment</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-6">
              {cartItems.map((item, index) => (
                 <li key={index} className="border-b pb-4 space-y-3">
                   <div className="flex justify-between items-start">
                     <div>
                       <p className="font-medium">{item.name}</p>
                       <p className="text-sm text-muted-foreground">
                         {item.schedule || ''}
                       </p>
                       <p className="text-sm text-muted-foreground">
                         {item.type.charAt(0).toUpperCase() + item.type.slice(1)}
                       </p>
                       {/* Payment Plan Details */}
                       {item.payment_plan && (
                         <div className="mt-1 space-y-1">
                           <Badge variant={item.is_subscription ? "default" : "secondary"} className="text-xs">
                             {item.is_subscription ? "Recurring" : "One-Time"}
                           </Badge>
                           <p className="text-xs text-muted-foreground">
                             {item.payment_plan_name || item.payment_plan}
                           </p>
                           {item.savings && item.savings > 0 && (
                             <p className="text-xs text-green-600">
                               You save ${item.savings.toFixed(2)}
                             </p>
                           )}
                         </div>
                       )}
                       {item.type === 'registration_fee' && item.description && (
                         <p className="text-xs text-orange-600 mt-1">
                           {item.description}
                         </p>
                       )}
                     </div>
                     <div className="text-right">
                       <p className="font-semibold">${item.price.toFixed(2)}</p>
                       {item.is_subscription && (
                         <p className="text-xs text-muted-foreground">
                           {item.payment_plan === 'monthly' ? '/month' : 
                            item.payment_plan === 'bi-monthly' ? '/2 months' : ''}
                         </p>
                       )}
                       {item.type === 'registration_fee' && (
                         <p className="text-xs text-muted-foreground">One-time fee</p>
                       )}
                       {!item.is_subscription && item.payment_plan && item.payment_plan !== 'monthly' && (
                         <p className="text-xs text-muted-foreground">
                           Covers {item.payment_plan === '6-months' ? '6 months' : 
                                   item.payment_plan === 'yearly' ? '12 months' : item.payment_plan}
                         </p>
                       )}
                     </div>
                   </div>
                  
                  {/* Child selection for classes only */}
                  {item.type === 'class' && (
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-foreground">
                        Enroll Child:
                      </label>
                      <Select
                        value={selectedStudents[item.id] || ""}
                        onValueChange={(value) => {
                          console.log("Select onValueChange triggered:", { itemId: item.id, value });
                          handleStudentChange(item.id, value);
                        }}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select a child" />
                        </SelectTrigger>
                        <SelectContent>
                          {students.map((student) => (
                            <SelectItem key={student.id} value={student.id}>
                              {student.first_name} {student.last_name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {students.length === 0 && (
                        <p className="text-sm text-orange-600">
                          No children found. Please add a child to your account first.
                        </p>
                      )}
                      {selectedStudents[item.id] && (
                        <p className="text-sm text-green-600">
                          Selected: {students.find(s => s.id === selectedStudents[item.id])?.first_name} {students.find(s => s.id === selectedStudents[item.id])?.last_name}
                        </p>
                      )}
                    </div>
                  )}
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
              disabled={isProcessing || students.length === 0}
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

export default CheckoutPage;
