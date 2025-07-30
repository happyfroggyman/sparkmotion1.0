import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[CREATE-SPARKMOTION-SUBSCRIPTION] ${step}${detailsStr}`);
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

    // Create Supabase admin client
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    // Get request body
    const { 
      priceId, 
      gymId
    } = await req.json();

    logStep("Request body parsed", { priceId, gymId });

    if (!priceId) {
      throw new Error("Price ID is required");
    }

    if (!gymId) {
      throw new Error("Gym ID is required");
    }

    // Verify the price exists in Stripe first
    try {
      const price = await stripe.prices.retrieve(priceId);
      logStep("Price retrieved successfully", { priceId, amount: price.unit_amount, currency: price.currency });
    } catch (priceError) {
      logStep("ERROR retrieving price", { priceId, error: priceError.message });
      throw new Error(`Invalid price ID: ${priceId}. Please check if the price exists in your Stripe dashboard.`);
    }

    // Get authenticated user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("No authorization header provided");
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
    if (userError) {
      throw new Error(`Authentication error: ${userError.message}`);
    }

    const user = userData.user;
    if (!user?.email) {
      throw new Error("User not authenticated or email not available");
    }
    logStep("User authenticated", { userId: user.id, email: user.email });

    // Verify user is admin of the gym
    const { data: userInfo, error: userInfoError } = await supabaseAdmin
      .from("users")
      .select("role, gym_id")
      .eq("id", user.id)
      .single();

    if (userInfoError || !userInfo) {
      throw new Error("User not found or has no permissions");
    }

    if (userInfo.role !== "admin" || userInfo.gym_id !== gymId) {
      throw new Error("User does not have permission to manage subscriptions for this gym");
    }

    // Check for existing active subscription
    const { data: existingSubscription } = await supabaseAdmin
      .from("subscriptions")
      .select("stripe_subscription_id, status")
      .eq("user_id", user.id)
      .eq("gym_id", gymId)
      .in("status", ["active", "trialing"])
      .maybeSingle();

    if (existingSubscription?.stripe_subscription_id) {
      // Return existing subscription
      const stripeSubscription = await stripe.subscriptions.retrieve(
        existingSubscription.stripe_subscription_id
      );
      
      return new Response(
        JSON.stringify({
          subscription_id: stripeSubscription.id,
          status: stripeSubscription.status,
          existing: true,
          current_period_end: stripeSubscription.current_period_end,
          cancel_at_period_end: stripeSubscription.cancel_at_period_end,
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        }
      );
    }

    // Check if Stripe customer exists for the user
    let customerId: string;
    const customers = await stripe.customers.list({
      email: user.email,
      limit: 1,
    });

    if (customers.data.length > 0) {
      customerId = customers.data[0].id;
      logStep("Existing customer found", { customerId });
    } else {
      // Create new Stripe customer
      const customer = await stripe.customers.create({
        email: user.email,
        name: `${user.user_metadata?.first_name || ''} ${user.user_metadata?.last_name || ''}`.trim() || user.email,
        metadata: {
          supabase_user_id: user.id,
          gym_id: gymId,
        },
      });
      customerId = customer.id;
      logStep("New customer created", { customerId });
    }

    // Create Stripe Checkout Session instead of direct subscription
    const checkoutSession = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ['card'],
      line_items: [{
        price: priceId,
        quantity: 1,
      }],
      mode: 'subscription',
      success_url: `${req.headers.get('origin') || 'http://localhost:3000'}/admin?subscription_success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${req.headers.get('origin') || 'http://localhost:3000'}/admin/subscribe?cancelled=true`,
      metadata: {
        supabase_user_id: user.id,
        gym_id: gymId,
      },
    });

    logStep("Checkout session created", { 
      sessionId: checkoutSession.id, 
      url: checkoutSession.url
    });

    // Return checkout URL for redirection
    return new Response(
      JSON.stringify({
        checkout_url: checkoutSession.url,
        session_id: checkoutSession.id,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR in create-sparkmotion-subscription", { message: errorMessage });
    
    return new Response(
      JSON.stringify({ 
        error: errorMessage,
        details: error instanceof Error ? error.stack : undefined 
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});