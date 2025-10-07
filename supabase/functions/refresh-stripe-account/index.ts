import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[REFRESH-STRIPE-ACCOUNT] ${step}${detailsStr}`);
};

serve(async (req) => {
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

    // Create Supabase client
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    // Get the authorization header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("No authorization header");
    }

    // Create client with user's token for auth
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { 
        global: { 
          headers: { Authorization: authHeader } 
        },
        auth: { persistSession: false }
      }
    );

    // Get the user
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser();
    if (userError || !user) {
      logStep("User authentication failed", { error: userError?.message });
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    logStep("User authenticated", { userId: user.id });

    // Get request body
    const { gymId } = await req.json();
    if (!gymId) {
      throw new Error("gymId is required");
    }

    logStep("Request body parsed", { gymId });

    // Verify user is admin for this gym
    const { data: userData, error: userDataError } = await supabaseAdmin
      .from("users")
      .select("role, gym_id")
      .eq("id", user.id)
      .single();

    if (userDataError || !userData) {
      logStep("Failed to get user data", { error: userDataError?.message });
      return new Response(JSON.stringify({ error: "User not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (userData.role !== "admin" || userData.gym_id !== gymId) {
      logStep("User not authorized", { role: userData.role, userGymId: userData.gym_id, requestedGymId: gymId });
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    logStep("User authorized", { role: userData.role, gymId: userData.gym_id });

    // Get the Stripe account ID from database
    const { data: gymStripeAccount, error: gymError } = await supabaseAdmin
      .from("gym_stripe_accounts")
      .select("stripe_account_id")
      .eq("gym_id", gymId)
      .single();

    if (gymError || !gymStripeAccount?.stripe_account_id) {
      logStep("No Stripe account found", { gymId, error: gymError?.message });
      return new Response(JSON.stringify({ error: "No Stripe account found for this gym" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const stripeAccountId = gymStripeAccount.stripe_account_id;
    logStep("Fetching Stripe account details", { stripeAccountId });

    // Retrieve account from Stripe
    const account = await stripe.accounts.retrieve(stripeAccountId);
    
    logStep("Stripe account retrieved", {
      accountId: account.id,
      chargesEnabled: account.charges_enabled,
      payoutsEnabled: account.payouts_enabled,
      detailsSubmitted: account.details_submitted
    });

    // Update the database
    const updateData = {
      account_status: account.charges_enabled ? 'active' : 'pending',
      onboarding_completed: account.details_submitted || false,
      payouts_enabled: account.payouts_enabled || false,
      updated_at: new Date().toISOString()
    };

    logStep("Updating gym_stripe_accounts", updateData);

    const { data: updatedAccount, error: updateError } = await supabaseAdmin
      .from("gym_stripe_accounts")
      .update(updateData)
      .eq("stripe_account_id", stripeAccountId)
      .select()
      .single();

    if (updateError) {
      logStep("Error updating gym stripe account", { error: updateError.message });
      return new Response(JSON.stringify({ error: "Failed to update account status" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    logStep("Account updated successfully", { accountId: stripeAccountId });

    return new Response(JSON.stringify({ 
      success: true,
      account: updatedAccount 
    }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR", { message: errorMessage });
    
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
