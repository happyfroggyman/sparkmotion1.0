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
      amount, 
      currency = "usd", 
      gymId, 
      description = "Gym payment",
      platformFeePercent = 0,
      payment_method_id 
    } = await req.json();

    logStep("Request body parsed", { 
      amount, 
      currency, 
      gymId, 
      description, 
      platformFeePercent,
      payment_method_id 
    });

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
    const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
    if (userError) {
      throw new Error(`Authentication error: ${userError.message}`);
    }

    const user = userData.user;
    if (!user?.email) {
      throw new Error("User not authenticated or email not available");
    }
    logStep("User authenticated", { userId: user.id, email: user.email });

    // Get gym's Stripe account
    const { data: gymStripeAccount, error: gymAccountError } = await supabaseAdmin
      .from("gym_stripe_accounts")
      .select("stripe_account_id, onboarding_completed, payouts_enabled")
      .eq("gym_id", gymId)
      .single();

    if (gymAccountError || !gymStripeAccount) {
      throw new Error("Gym Stripe account not found. Please complete onboarding first.");
    }

    if (!gymStripeAccount.onboarding_completed) {
      throw new Error("Gym Stripe account onboarding not completed");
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
        },
      });
      customerId = customer.id;
      logStep("New customer created", { customerId });
    }

    // Calculate platform fee
    const platformFeeAmount = Math.round((amount * platformFeePercent) / 100);
    const amountInCents = Math.round(amount * 100); // Convert to cents

    // Create payment intent with destination charges (goes to gym's account)
    const paymentIntentParams: Stripe.PaymentIntentCreateParams = {
      amount: amountInCents,
      currency,
      customer: customerId,
      description,
      metadata: {
        supabase_user_id: user.id,
        gym_id: gymId,
        platform_fee_amount: platformFeeAmount.toString(),
      },
      automatic_payment_methods: {
        enabled: true,
      },
      // Route payment to gym's connected account
      transfer_data: {
        destination: gymStripeAccount.stripe_account_id,
      },
    };

    // Add platform fee if specified
    if (platformFeeAmount > 0) {
      paymentIntentParams.application_fee_amount = platformFeeAmount;
    }

    // If payment method is provided, attach it and confirm
    if (payment_method_id) {
      paymentIntentParams.payment_method = payment_method_id;
      paymentIntentParams.confirm = true;
      paymentIntentParams.return_url = `${req.headers.get("origin")}/parent-portal?payment=success`;
    }

    const paymentIntent = await stripe.paymentIntents.create(paymentIntentParams);

    logStep("Payment intent created", { 
      paymentIntentId: paymentIntent.id, 
      status: paymentIntent.status,
      amount: paymentIntent.amount,
      platformFee: platformFeeAmount
    });

    // Store payment record in orders table
    const { error: orderError } = await supabaseAdmin
      .from("orders")
      .insert({
        gym_id: gymId,
        user_id: user.id,
        stripe_session_id: paymentIntent.id, // Using payment intent ID as session ID
        stripe_payment_intent_id: paymentIntent.id,
        amount_total: amount,
        status: "pending",
      });

    if (orderError) {
      logStep("Warning: Failed to create order record", { error: orderError.message });
    }

    // Return payment intent details
    return new Response(
      JSON.stringify({
        payment_intent_id: paymentIntent.id,
        client_secret: paymentIntent.client_secret,
        status: paymentIntent.status,
        customer_id: customerId,
        platform_fee: platformFeeAmount,
        gym_amount: amountInCents - platformFeeAmount,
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
        details: error instanceof Error ? error.stack : undefined 
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});