
import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";

interface AdminDashboardProps {}

const AdminDashboard: React.FC<AdminDashboardProps> = () => {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [stripeConnected, setStripeConnected] = useState(false);
  const [stripeLoading, setStripeLoading] = useState(false);

  useEffect(() => {
    checkStripeConnection();
  }, [profile]);

  const checkStripeConnection = async () => {
    if (!profile?.gym_id) return;

    try {
      const { data, error } = await supabase
        .from('gyms')
        .select('stripe_account_id')
        .eq('id', profile.gym_id)
        .single();

      if (error) throw error;

      setStripeConnected(!!data?.stripe_account_id);
    } catch (err: any) {
      console.error('Error checking Stripe connection:', err);
      toast({
        title: "Error",
        description: "Failed to check Stripe connection status.",
        variant: "destructive"
      });
    }
  };

  const handleConnectStripe = () => {
    setStripeLoading(true);
    // Redirect to Stripe Connect OAuth flow
    const clientId = import.meta.env.VITE_STRIPE_CLIENT_ID;
    if (!clientId) {
      toast({
        title: "Configuration Error",
        description: "Stripe Client ID is not configured.",
        variant: "destructive"
      });
      setStripeLoading(false);
      return;
    }

    const redirectUri = `${window.location.origin}/admin/stripe-callback`;
    const stripeConnectUrl = `https://connect.stripe.com/oauth/authorize?response_type=code&client_id=${clientId}&scope=read_write&redirect_uri=${encodeURIComponent(redirectUri)}`;
    
    window.location.href = stripeConnectUrl;
  };

  return (
    <div className="p-6">
      <Card>
        <CardHeader>
          <CardTitle>Admin Dashboard</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-8">
            <h2 className="text-xl font-semibold mb-4">Payment Processing</h2>
            
            <Card>
              <CardContent className="p-6">
                <div className="flex flex-col space-y-4">
                  <div>
                    <h3 className="text-lg font-medium">Stripe Connect</h3>
                    <p className="text-muted-foreground mb-4">
                      Connect your gym's Stripe account to accept payments directly to your bank account.
                    </p>
                  </div>
                  
                  {stripeConnected ? (
                    <div className="bg-green-50 text-green-700 p-4 rounded-md flex items-center">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      <span>Your Stripe account is connected and ready to accept payments.</span>
                    </div>
                  ) : (
                    <Button 
                      onClick={handleConnectStripe} 
                      disabled={stripeLoading}
                      className="bg-[#6772e5] hover:bg-[#5469d4] text-white"
                    >
                      {stripeLoading ? (
                        <>
                          <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-b-transparent"></div>
                          Connecting...
                        </>
                      ) : (
                        <>Connect with Stripe</>
                      )}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminDashboard;
