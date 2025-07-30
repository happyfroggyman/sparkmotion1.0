import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[ONBOARD-GYM-STRIPE] ${step}${detailsStr}`);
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
    const { gymId, type = "custom" } = await req.json();
    logStep("Request body parsed", { gymId, type });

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

    // Verify user has permission to onboard this gym
    const { data: userInfo, error: userInfoError } = await supabaseAdmin
      .from("users")
      .select("role, gym_id")
      .eq("id", user.id)
      .single();

    if (userInfoError || !userInfo) {
      throw new Error("User not found or has no permissions");
    }

    if (userInfo.role !== "admin" || userInfo.gym_id !== gymId) {
      throw new Error("User does not have permission to onboard this gym");
    }

    // Get gym information
    const { data: gymData, error: gymError } = await supabaseAdmin
      .from("gyms")
      .select("name")
      .eq("id", gymId)
      .single();

    if (gymError || !gymData) {
      throw new Error("Gym not found");
    }

    // Check if gym already has a Stripe account
    const { data: existingAccount } = await supabaseAdmin
      .from("gym_stripe_accounts")
      .select("stripe_account_id")
      .eq("gym_id", gymId)
      .single();

    if (existingAccount?.stripe_account_id) {
      logStep("Existing account found", { accountId: existingAccount.stripe_account_id });
      
      // Create account link for existing account
      const accountLink = await stripe.accountLinks.create({
        account: existingAccount.stripe_account_id,
        refresh_url: `${req.headers.get("origin")}/classes?tab=payment`,
        return_url: `${req.headers.get("origin")}/classes?tab=payment&stripe_success=true`,
        type: "account_onboarding",
      });

      return new Response(
        JSON.stringify({ 
          accountId: existingAccount.stripe_account_id,
          url: accountLink.url,
          existing: true 
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
      );
    }

    // Create new Stripe Connect account
    const account = await stripe.accounts.create({
      type: type === "express" ? "express" : "custom",
      email: user.email,
      business_type: "company",
      company: {
        name: gymData.name,
      },
      capabilities: {
        card_payments: { requested: true },
        transfers: { requested: true },
      },
      metadata: {
        gym_id: gymId,
        created_by: user.id,
      },
    });

    logStep("Stripe account created", { accountId: account.id, type: account.type });

    // Store account in gym_stripe_accounts table
    const { error: insertError } = await supabaseAdmin
      .from("gym_stripe_accounts")
      .insert({
        gym_id: gymId,
        stripe_account_id: account.id,
        account_status: "pending",
        onboarding_completed: false,
        payouts_enabled: false,
      });

    if (insertError) {
      throw new Error(`Failed to store Stripe account: ${insertError.message}`);
    }

    // Create account link for onboarding
    const accountLink = await stripe.accountLinks.create({
      account: account.id,
      refresh_url: `${req.headers.get("origin")}/classes?tab=payment`,
      return_url: `${req.headers.get("origin")}/classes?tab=payment&stripe_success=true`,
      type: "account_onboarding",
    });

    logStep("Account link created", { url: accountLink.url });

    return new Response(
      JSON.stringify({
        accountId: account.id,
        url: accountLink.url,
        existing: false,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR in onboard-gym-stripe", { message: errorMessage });
    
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