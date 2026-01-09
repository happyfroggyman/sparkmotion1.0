import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[CREATE-SETUP-INTENT] ${step}${detailsStr}`);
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
    if (!user?.id || !user?.email) {
      throw new Error("User not authenticated or email not available");
    }
    logStep("User authenticated", { userId: user.id, email: user.email });

    // Get user's gym_id from profile
    const { data: userProfile, error: profileError } = await supabaseServiceRole
      .from('users')
      .select('gym_id')
      .eq('id', user.id)
      .single();

    if (profileError || !userProfile?.gym_id) {
      throw new Error("No gym found for user");
    }

    const gymId = userProfile.gym_id;
    logStep("Got user gym", { gymId });

    // Check for existing stripe customer
    let { data: stripeCustomer } = await supabaseServiceRole
      .from('stripe_customers')
      .select('stripe_customer_id')
      .eq('user_id', user.id)
      .eq('gym_id', gymId)
      .single();

    let customerId: string;

    if (!stripeCustomer) {
      logStep("No stripe customer found, creating new one");
      
      const customer = await stripe.customers.create({
        email: user.email,
        metadata: {
          user_id: user.id,
          gym_id: gymId,
        },
      });
      
      customerId = customer.id;
      logStep("Created Stripe customer", { customerId });

      await supabaseServiceRole
        .from('stripe_customers')
        .insert({
          user_id: user.id,
          gym_id: gymId,
          stripe_customer_id: customerId,
        });
    } else {
      customerId = stripeCustomer.stripe_customer_id;
      logStep("Found existing stripe customer", { customerId });
    }

    // Create a SetupIntent for adding a new payment method
    const setupIntent = await stripe.setupIntents.create({
      customer: customerId,
      payment_method_types: ["card"],
      usage: "off_session", // Allow using the card for future payments
    });

    logStep("Created SetupIntent", { setupIntentId: setupIntent.id });

    return new Response(
      JSON.stringify({ 
        client_secret: setupIntent.client_secret,
        customer_id: customerId,
        setup_intent_id: setupIntent.id
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR in create-setup-intent", { message: errorMessage });
    
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});
