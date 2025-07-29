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
      gymId,
      payment_method_id 
    } = await req.json();

    logStep("Request body parsed", { priceId, gymId, payment_method_id });

    if (!priceId) {
      throw new Error("Price ID is required");
    }

    if (!gymId) {
      throw new Error("Gym ID is required");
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

    // Check for existing active subscription
    const { data: existingSubscription } = await supabaseAdmin
      .from("subscriptions")
      .select("stripe_subscription_id, status")
      .eq("user_id", user.id)
      .eq("gym_id", gymId)
      .in("status", ["active", "trialing"])
      .single();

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

    // Create subscription parameters
    const subscriptionParams: Stripe.SubscriptionCreateParams = {
      customer: customerId,
      items: [{ price: priceId }],
      payment_behavior: "default_incomplete",
      payment_settings: { save_default_payment_method: "on_subscription" },
      expand: ["latest_invoice.payment_intent"],
      metadata: {
        supabase_user_id: user.id,
        gym_id: gymId,
      },
    };

    // If payment method is provided, attach it
    if (payment_method_id) {
      subscriptionParams.default_payment_method = payment_method_id;
    }

    // Create subscription
    const subscription = await stripe.subscriptions.create(subscriptionParams);

    logStep("Subscription created", { 
      subscriptionId: subscription.id, 
      status: subscription.status,
      currentPeriodEnd: subscription.current_period_end
    });

    // Store subscription in database
    const { error: subscriptionError } = await supabaseAdmin
      .from("subscriptions")
      .upsert({
        user_id: user.id,
        gym_id: gymId,
        stripe_subscription_id: subscription.id,
        status: subscription.status,
        plan: "SparkMotion Pro", // You can make this dynamic based on priceId
      });

    if (subscriptionError) {
      logStep("Warning: Failed to store subscription", { error: subscriptionError.message });
    }

    // Extract payment intent details if available
    let clientSecret: string | undefined;
    if (subscription.latest_invoice && typeof subscription.latest_invoice === "object") {
      const invoice = subscription.latest_invoice as Stripe.Invoice;
      if (invoice.payment_intent && typeof invoice.payment_intent === "object") {
        const paymentIntent = invoice.payment_intent as Stripe.PaymentIntent;
        clientSecret = paymentIntent.client_secret || undefined;
      }
    }

    // Return subscription details
    return new Response(
      JSON.stringify({
        subscription_id: subscription.id,
        status: subscription.status,
        client_secret: clientSecret,
        current_period_end: subscription.current_period_end,
        cancel_at_period_end: subscription.cancel_at_period_end,
        existing: false,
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