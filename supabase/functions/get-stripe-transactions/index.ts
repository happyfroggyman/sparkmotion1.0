import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[GET-STRIPE-TRANSACTIONS] ${step}${detailsStr}`);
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

    // Parse request body for optional limit
    let limit = 50;
    try {
      const body = await req.json();
      if (body.limit && typeof body.limit === 'number') {
        limit = Math.min(body.limit, 100); // Max 100
      }
    } catch {
      // No body or invalid JSON, use default limit
    }

    // Get authenticated user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("No authorization header provided");
    }

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? ""
    );

    const supabaseServiceRole = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    if (userError) {
      throw new Error(`Authentication error: ${userError.message}`);
    }

    const user = userData.user;
    if (!user?.id) {
      throw new Error("User not authenticated");
    }
    logStep("User authenticated", { userId: user.id });

    // Get user's gym_id
    const { data: userProfile, error: profileError } = await supabaseServiceRole
      .from('users')
      .select('gym_id')
      .eq('id', user.id)
      .single();

    if (profileError || !userProfile?.gym_id) {
      logStep("No gym found for user");
      return new Response(
        JSON.stringify({ transactions: [] }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
      );
    }

    const gymId = userProfile.gym_id;

    // Get stripe customer
    const { data: stripeCustomer } = await supabaseServiceRole
      .from('stripe_customers')
      .select('stripe_customer_id')
      .eq('user_id', user.id)
      .eq('gym_id', gymId)
      .single();

    if (!stripeCustomer) {
      logStep("No stripe customer found for user");
      return new Response(
        JSON.stringify({ transactions: [] }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
      );
    }

    const customerId = stripeCustomer.stripe_customer_id;
    logStep("Found stripe customer", { customerId });

    // Fetch payment intents for this customer
    const paymentIntents = await stripe.paymentIntents.list({
      customer: customerId,
      limit: limit,
    });

    logStep("Fetched payment intents", { count: paymentIntents.data.length });

    // Format transactions
    const transactions = paymentIntents.data.map((pi) => {
      let status: 'succeeded' | 'pending' | 'failed' | 'refunded' = 'pending';
      if (pi.status === 'succeeded') {
        status = 'succeeded';
      } else if (pi.status === 'canceled' || pi.status === 'requires_payment_method') {
        status = 'failed';
      }

      // Check for refunds
      const refundedAmount = pi.charges?.data?.[0]?.amount_refunded || 0;
      if (refundedAmount > 0 && refundedAmount >= pi.amount) {
        status = 'refunded';
      }

      // Get card details if available
      const charge = pi.charges?.data?.[0];
      const paymentMethod = charge?.payment_method_details?.card;

      return {
        id: pi.id,
        date: new Date(pi.created * 1000).toISOString(),
        description: pi.description || 'Payment',
        amount: pi.amount,
        currency: pi.currency,
        status,
        type: 'payment' as const,
        card_last4: paymentMethod?.last4,
        card_brand: paymentMethod?.brand,
        refunded_amount: refundedAmount,
      };
    });

    return new Response(
      JSON.stringify({ 
        transactions,
        has_more: paymentIntents.has_more 
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR in get-stripe-transactions", { message: errorMessage });
    
    return new Response(
      JSON.stringify({ 
        error: errorMessage,
        transactions: [] 
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});
