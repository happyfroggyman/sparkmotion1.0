import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[CANCEL-SUBSCRIPTION] ${step}${detailsStr}`);
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logStep("Function started");

    // Get Stripe secret key
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) {
      throw new Error("STRIPE_SECRET_KEY is not set");
    }

    // Initialize Stripe
    const stripe = new Stripe(stripeKey, {
      apiVersion: "2023-10-16",
    });

    // Create Supabase client with user's auth token
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

    // Get the auth token from the request
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("Missing Authorization header");
    }

    const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false },
    });

    // Get authenticated user
    const { data: { user }, error: userError } = await supabaseUser.auth.getUser();
    if (userError || !user) {
      throw new Error("User not authenticated");
    }

    logStep("User authenticated", { userId: user.id });

    // Parse request body
    const { reactivate } = await req.json();
    logStep("Request body", { reactivate });

    // Create admin client for database operations
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { persistSession: false },
    });

    // Get user's subscription
    const { data: subscription, error: subError } = await supabaseAdmin
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .in('status', ['active', 'trialing'])
      .single();

    if (subError || !subscription) {
      logStep("No active subscription found", { error: subError?.message });
      throw new Error("No active subscription found");
    }

    logStep("Found subscription", { 
      subscriptionId: subscription.id,
      stripeSubscriptionId: subscription.stripe_subscription_id 
    });

    if (!subscription.stripe_subscription_id) {
      throw new Error("No Stripe subscription ID found");
    }

    if (reactivate) {
      // Reactivate subscription - remove cancellation
      logStep("Reactivating subscription");
      
      const updatedSubscription = await stripe.subscriptions.update(
        subscription.stripe_subscription_id,
        { cancel_at_period_end: false }
      );

      logStep("Stripe subscription reactivated", { 
        cancelAtPeriodEnd: updatedSubscription.cancel_at_period_end 
      });

      // Update database
      const { error: updateError } = await supabaseAdmin
        .from('subscriptions')
        .update({
          cancel_at_period_end: false,
          status: 'active'
        })
        .eq('id', subscription.id);

      if (updateError) {
        logStep("Error updating database", { error: updateError.message });
        throw new Error("Failed to update subscription in database");
      }

      logStep("Subscription reactivated successfully");

      return new Response(
        JSON.stringify({ 
          success: true, 
          message: "Subscription reactivated successfully" 
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );

    } else {
      // Cancel subscription at period end
      logStep("Cancelling subscription at period end");

      const updatedSubscription = await stripe.subscriptions.update(
        subscription.stripe_subscription_id,
        { cancel_at_period_end: true }
      );

      logStep("Stripe subscription updated", { 
        cancelAtPeriodEnd: updatedSubscription.cancel_at_period_end,
        currentPeriodEnd: updatedSubscription.current_period_end
      });

      // Update database
      const { error: updateError } = await supabaseAdmin
        .from('subscriptions')
        .update({
          cancel_at_period_end: true,
          current_period_end: new Date(updatedSubscription.current_period_end * 1000).toISOString()
        })
        .eq('id', subscription.id);

      if (updateError) {
        logStep("Error updating database", { error: updateError.message });
        throw new Error("Failed to update subscription in database");
      }

      logStep("Subscription cancelled successfully");

      return new Response(
        JSON.stringify({ 
          success: true, 
          message: "Subscription will be cancelled at the end of the billing period",
          current_period_end: new Date(updatedSubscription.current_period_end * 1000).toISOString()
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR", { message: errorMessage });
    
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 400,
      }
    );
  }
});
