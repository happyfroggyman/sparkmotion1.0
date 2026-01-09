import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[GET-PAYMENT-METHODS] ${step}${detailsStr}`);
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
      logStep("No gym found for user", { error: profileError });
      return new Response(
        JSON.stringify({ payment_methods: [], customer_id: null }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
      );
    }

    const gymId = userProfile.gym_id;
    logStep("Got user gym", { gymId });

    // Check for existing stripe customer in stripe_customers table
    let { data: stripeCustomer, error: customerError } = await supabaseServiceRole
      .from('stripe_customers')
      .select('stripe_customer_id')
      .eq('user_id', user.id)
      .eq('gym_id', gymId)
      .single();

    let customerId: string;

    if (!stripeCustomer) {
      logStep("No stripe customer found, creating new one");
      
      // Create new Stripe customer
      const customer = await stripe.customers.create({
        email: user.email,
        metadata: {
          user_id: user.id,
          gym_id: gymId,
        },
      });
      
      customerId = customer.id;
      logStep("Created Stripe customer", { customerId });

      // Save to stripe_customers table
      const { error: insertError } = await supabaseServiceRole
        .from('stripe_customers')
        .insert({
          user_id: user.id,
          gym_id: gymId,
          stripe_customer_id: customerId,
        });

      if (insertError) {
        logStep("Error saving stripe customer", { error: insertError });
        // Don't fail - customer was created in Stripe
      }
    } else {
      customerId = stripeCustomer.stripe_customer_id;
      logStep("Found existing stripe customer", { customerId });
    }

    // Get payment methods for the customer
    const paymentMethods = await stripe.paymentMethods.list({
      customer: customerId,
      type: "card",
    });

    logStep("Payment methods retrieved", { count: paymentMethods.data.length });

    // Get customer's default payment method
    const customer = await stripe.customers.retrieve(customerId);
    const defaultPaymentMethodId = (customer as Stripe.Customer).invoice_settings?.default_payment_method;

    // Format payment methods for frontend
    const formattedMethods = paymentMethods.data.map((method) => ({
      id: method.id,
      type: "card",
      card: {
        brand: method.card?.brand || "unknown",
        last4: method.card?.last4 || "****",
        exp_month: method.card?.exp_month,
        exp_year: method.card?.exp_year,
      },
      is_default: method.id === defaultPaymentMethodId,
    }));

    return new Response(
      JSON.stringify({ 
        payment_methods: formattedMethods,
        customer_id: customerId 
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR in get-payment-methods", { message: errorMessage });
    
    return new Response(
      JSON.stringify({ 
        error: errorMessage,
        payment_methods: [] 
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});
