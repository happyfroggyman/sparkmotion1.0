import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[CREATE-GYM-PAYMENT-INTENT] ${step}${detailsStr}`);
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logStep("Function started");

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) {
      throw new Error("STRIPE_SECRET_KEY is not set");
    }

    const stripe = new Stripe(stripeKey, {
      apiVersion: "2023-10-16",
    });

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    // Get request body
    const { amount, currency = "usd", gymId, description = "Gym payment", items } = await req.json();
    logStep("Request body parsed", { amount, currency, gymId, description });

    if (!amount || amount <= 0) {
      throw new Error("Invalid amount provided");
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
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    if (userError) {
      throw new Error(`Authentication error: ${userError.message}`);
    }

    const user = userData.user;
    if (!user?.email) {
      throw new Error("User not authenticated or email not available");
    }
    logStep("User authenticated", { userId: user.id, email: user.email });

    // Get gym's Stripe account
    const { data: gymStripeAccount, error: gymAccountError } = await supabaseClient
      .from("gym_stripe_accounts")
      .select("stripe_account_id, onboarding_completed")
      .eq("gym_id", gymId)
      .single();

    if (gymAccountError || !gymStripeAccount) {
      throw new Error("Gym Stripe account not found. Please connect Stripe first.");
    }

    if (!gymStripeAccount.onboarding_completed) {
      throw new Error("Gym Stripe account onboarding not completed.");
    }

    // Check if Stripe customer exists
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
        },
      });
      customerId = customer.id;
      logStep("New customer created", { customerId });
    }

    // Calculate platform fee (5% for SparkMotion)
    const platformFeePercent = 0.05;
    const totalAmountCents = Math.round(amount * 100);
    const platformFeeCents = Math.round(totalAmountCents * platformFeePercent);

    // Create payment intent with transfer to gym account
    const paymentIntent = await stripe.paymentIntents.create({
      amount: totalAmountCents,
      currency,
      customer: customerId,
      description,
      metadata: {
        supabase_user_id: user.id,
        gym_id: gymId,
      },
      transfer_data: {
        destination: gymStripeAccount.stripe_account_id,
        amount: totalAmountCents - platformFeeCents, // Amount that goes to gym
      },
      application_fee_amount: platformFeeCents, // SparkMotion's fee
      automatic_payment_methods: {
        enabled: true,
      },
    });

    logStep("Payment intent created", { 
      paymentIntentId: paymentIntent.id, 
      amount: totalAmountCents,
      platformFee: platformFeeCents,
      gymAmount: totalAmountCents - platformFeeCents
    });

    // Store payment information in orders table
    const { error: orderError } = await supabaseClient
      .from("orders")
      .insert({
        gym_id: gymId,
        user_id: user.id,
        items: items || [],
        amount_total: totalAmountCents,
        status: "pending",
        stripe_payment_intent_id: paymentIntent.id,
      });

    if (orderError) {
      logStep("Warning: Failed to store order", { error: orderError.message });
      // Don't fail the payment intent creation if order storage fails
    }

    return new Response(
      JSON.stringify({
        payment_intent_id: paymentIntent.id,
        client_secret: paymentIntent.client_secret,
        status: paymentIntent.status,
        customer_id: customerId,
        platform_fee: platformFeeCents,
        gym_amount: totalAmountCents - platformFeeCents,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR in create-gym-payment-intent", { message: errorMessage });
    
    return new Response(
      JSON.stringify({ 
        error: errorMessage,
        timestamp: new Date().toISOString()
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});