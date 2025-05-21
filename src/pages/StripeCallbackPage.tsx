
import React, { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";

const StripeCallbackPage: React.FC = () => {
  const { profile } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const handleStripeCallback = async () => {
      if (!profile?.id) {
        toast({
          title: "Error",
          description: "User profile not found. Please login again.",
          variant: "destructive"
        });
        setLoading(false);
        return;
      }

      const code = searchParams.get("code");
      if (!code) {
        toast({
          title: "Error",
          description: "Authorization code not found.",
          variant: "destructive"
        });
        setLoading(false);
        return;
      }

      try {
        // Call our edge function to exchange the code for a Stripe account ID
        const response = await fetch(`${process.env.VITE_SUPABASE_URL}/functions/v1/stripe-connect-callback`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${process.env.VITE_SUPABASE_ANON_KEY}`
          },
          body: JSON.stringify({
            code,
            gymId: profile.gym_id
          })
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to connect Stripe account");
        }

        toast({
          title: "Stripe Connected",
          description: "Your Stripe account has been successfully connected!",
        });

        // Redirect back to admin dashboard
        setTimeout(() => {
          navigate("/admin");
        }, 2000);
      } catch (err: any) {
        console.error("Error in Stripe callback:", err);
        toast({
          title: "Connection Failed",
          description: err.message || "Failed to connect Stripe account.",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    };

    handleStripeCallback();
  }, [profile, searchParams, navigate, toast]);

  return (
    <div className="p-6">
      <Card>
        <CardHeader>
          <CardTitle>{loading ? "Connecting Stripe Account" : "Stripe Connection Result"}</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex flex-col items-center justify-center py-6">
              <div className="animate-spin h-6 w-6 border-4 border-primary border-t-transparent rounded-full mb-4"></div>
              <p>Please wait while we connect your Stripe account...</p>
            </div>
          ) : (
            <p>Stripe account connected successfully! Redirecting...</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default StripeCallbackPage;
