
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

console.log("Starting create-subscription Edge Function");

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log("Received request:", {
      method: req.method,
      headers: Object.fromEntries(req.headers.entries()),
    });

    if (req.method !== "POST") {
      console.log("Method not allowed:", req.method);
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let body;
    try {
      body = await req.json();
      console.log("Request body:", body);
    } catch (error) {
      console.error("Error parsing request body:", error);
      return new Response(JSON.stringify({ error: "Invalid request body" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { userId, gymId, plan, trialPeriodDays, amount } = body;

    // Validate input - gymId is now optional
    if (!userId) {
      console.log("Missing required fields:", { userId, gymId, plan });
      return new Response(JSON.stringify({ error: "userId is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!plan || !['trial', 'monthly'].includes(plan)) {
      console.log("Invalid plan:", plan);
      return new Response(JSON.stringify({ error: "plan must be 'trial' or 'monthly'" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const stripeSecretKey = Deno.env.get("STRIPE_SECRET_KEY");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    console.log("Environment variables:", {
      stripeSecretKey: stripeSecretKey ? "[REDACTED]" : "MISSING",
      supabaseUrl: supabaseUrl || "MISSING",
      supabaseServiceRoleKey: supabaseServiceRoleKey ? "[REDACTED]" : "MISSING",
    });

    if (!stripeSecretKey || !supabaseUrl || !supabaseServiceRoleKey) {
      console.log("Missing environment variables");
      return new Response(JSON.stringify({ error: "Missing environment variables" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const stripe = new Stripe(stripeSecretKey, {
      apiVersion: "2023-10-16",
    });

    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

    // Create Stripe Checkout session for subscription
    const sessionConfig: any = {
      payment_method_types: ["card"],
      mode: "subscription",
      success_url: `${req.headers.get("origin") || "http://localhost:3000"}/admin/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${req.headers.get("origin") || "http://localhost:3000"}/admin/subscribe`,
      metadata: {
        user_id: userId,
        gym_id: gymId || "",
        plan: plan,
      },
    };

    if (plan === 'trial') {
      // Create trial subscription with $0 price
      sessionConfig.line_items = [{
        price_data: {
          currency: 'usd',
          product_data: {
            name: 'SparkMotion Admin Dashboard - Free Trial',
            description: '7-day free trial of gym management features',
          },
          unit_amount: 0,
          recurring: {
            interval: 'month',
          },
        },
        quantity: 1,
      }];
      sessionConfig.subscription_data = {
        trial_period_days: trialPeriodDays || 7,
      };
    } else if (plan === 'monthly') {
      // Create monthly subscription
      sessionConfig.line_items = [{
        price_data: {
          currency: 'usd',
          product_data: {
            name: 'SparkMotion Admin Dashboard - Monthly',
            description: 'Full access to gym management features',
          },
          unit_amount: amount || 25000, // $250 in cents
          recurring: {
            interval: 'month',
          },
        },
        quantity: 1,
      }];
    } else {
      return new Response(JSON.stringify({ error: "Invalid plan type" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log("Creating Stripe session with config:", JSON.stringify(sessionConfig, null, 2));

    const session = await stripe.checkout.sessions.create(sessionConfig);

    console.log("Created Stripe Checkout session:", session.id);

    // Store the subscription intent in Supabase (will be updated by webhook)
    const trialEndDate = plan === 'trial' 
      ? new Date(Date.now() + (trialPeriodDays || 7) * 24 * 60 * 60 * 1000).toISOString()
      : null;

    const subscriptionData = {
      user_id: userId,
      stripe_subscription_id: session.id, // Temporary; will be updated by webhook
      status: 'pending',
      plan: plan,
      trial_end: trialEndDate,
    };

    // Only add gym_id if it's provided
    if (gymId) {
      subscriptionData.gym_id = gymId;
    }

    console.log("Inserting subscription data:", subscriptionData);

    const { error: insertError } = await supabase
      .from('subscriptions')
      .insert(subscriptionData);

    if (insertError) {
      console.error("Error inserting subscription:", insertError);
      return new Response(JSON.stringify({ error: "Failed to insert subscription: " + insertError.message }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log("Inserted pending subscription for user:", userId);

    return new Response(JSON.stringify({ url: session.url }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Unexpected error in create-subscription:", error);
    return new Response(JSON.stringify({ error: error.message || "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
