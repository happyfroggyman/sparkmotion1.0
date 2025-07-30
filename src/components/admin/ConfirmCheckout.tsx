import React, { useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';

const ConfirmCheckout: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const checkoutUrl = searchParams.get('checkout_url');

  useEffect(() => {
    if (checkoutUrl) {
      const decodedUrl = decodeURIComponent(checkoutUrl);
      console.log('ConfirmCheckout: Initiating top-level redirect to:', decodedUrl);
      
      // Add a small delay to ensure the component is mounted and user can see the message
      const redirectTimer = setTimeout(() => {
        console.log('ConfirmCheckout: Executing window.location.href redirect');
        window.location.href = decodedUrl; // Force top-level redirect
      }, 1000);

      return () => clearTimeout(redirectTimer);
    } else {
      console.error('ConfirmCheckout: No checkout URL provided');
      toast({ 
        title: "Error", 
        description: "No checkout URL provided", 
        variant: "destructive" 
      });
      navigate('/admin/subscribe');
    }
  }, [checkoutUrl, navigate, toast]);

  const handleBackToSubscribe = () => {
    navigate('/admin/subscribe');
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20 flex items-center justify-center p-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <CardTitle className="text-2xl">Redirecting to Stripe Checkout</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
          <p className="text-muted-foreground">
            You will be redirected to Stripe Checkout in a new window to complete your subscription.
          </p>
          {checkoutUrl && (
            <p className="text-sm text-muted-foreground">
              If the redirect doesn't happen automatically, you'll have the option to continue manually.
            </p>
          )}
          <div className="pt-4">
            <Button 
              variant="outline" 
              onClick={handleBackToSubscribe}
              className="w-full"
            >
              Back to Plans
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ConfirmCheckout;