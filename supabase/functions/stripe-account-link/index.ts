import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[STRIPE-ACCOUNT-LINK] ${step}${detailsStr}`);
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
      logStep("ERROR: STRIPE_SECRET_KEY is not set");
      throw new Error("STRIPE_SECRET_KEY is not set");
    }

    // Initialize Stripe
    const stripe = new Stripe(stripeKey, {
      apiVersion: "2023-10-16",
    });
    logStep("Stripe initialized");

    // Create Supabase admin client
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );
    logStep("Supabase admin client created");

    // Parse request body
    let gymId;
    try {
      const bodyText = await req.text();
      logStep("Raw request body received", { bodyText });
      
      if (!bodyText || bodyText.trim() === '') {
        throw new Error("Empty request body");
      }
      
      const body = JSON.parse(bodyText);
      gymId = body.gymId;
      logStep("Request body parsed", { gymId });
    } catch (parseError) {
      logStep("ERROR: Failed to parse request body", { error: parseError.message });
      throw new Error(`Invalid JSON in request body: ${parseError.message}`);
    }

    if (!gymId) {
      logStep("ERROR: Missing gymId parameter");
      throw new Error("Missing gymId parameter");
    }

    // Get authenticated user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      logStep("ERROR: No authorization header provided");
      throw new Error("No authorization header provided");
    }

    const token = authHeader.replace("Bearer ", "");
    logStep("Attempting to authenticate user");
    
    const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
    if (userError) {
      logStep("ERROR: Authentication failed", { error: userError.message });
      throw new Error(`Authentication error: ${userError.message}`);
    }

    const user = userData.user;
    logStep("User authenticated", { userId: user?.id });

    // Verify user has permission to access this gym
    logStep("Checking user permissions");
    const { data: userInfo, error: userInfoError } = await supabaseAdmin
      .from("users")
      .select("role, gym_id")
      .eq("id", user.id)
      .single();

    if (userInfoError) {
      logStep("ERROR: User info query failed", { error: userInfoError });
      throw new Error(`User not found: ${userInfoError.message}`);
    }

    if (!userInfo) {
      logStep("ERROR: No user info found");
      throw new Error("User not found or has no permissions");
    }

    logStep("User info retrieved", { role: userInfo.role, gymId: userInfo.gym_id });

    if (userInfo.role !== "admin" || userInfo.gym_id !== gymId) {
      logStep("ERROR: Permission denied", { userRole: userInfo.role, userGymId: userInfo.gym_id, requestedGymId: gymId });
      throw new Error("User does not have permission to access this gym's Stripe account");
    }

    // Get existing Stripe account
    logStep("Fetching existing Stripe account");
    const { data: existingAccount, error: existingAccountError } = await supabaseAdmin
      .from("gym_stripe_accounts")
      .select("stripe_account_id, onboarding_completed")
      .eq("gym_id", gymId)
      .single();

    if (existingAccountError) {
      logStep("ERROR: Failed to fetch existing account", { error: existingAccountError });
      throw new Error(`No Stripe account found for this gym: ${existingAccountError.message}`);
    }

    if (!existingAccount?.stripe_account_id) {
      logStep("ERROR: No Stripe account found");
      throw new Error("No Stripe account found for this gym");
    }

    logStep("Existing account found", { 
      accountId: existingAccount.stripe_account_id,
      onboardingCompleted: existingAccount.onboarding_completed 
    });

    // Create account link for onboarding/re-onboarding
    const origin = req.headers.get("origin") || Deno.env.get("APP_URL") || "http://localhost:3000";
    logStep("Creating account link", { origin, accountId: existingAccount.stripe_account_id });
    
    try {
      const accountLink = await stripe.accountLinks.create({
        account: existingAccount.stripe_account_id,
        refresh_url: `${origin}/classes?tab=payment`,
        return_url: `${origin}/classes?tab=payment&stripe_success=true`,
        type: "account_onboarding",
      });
      
      logStep("Account link created successfully", { url: accountLink.url });

      return new Response(
        JSON.stringify({ 
          accountId: existingAccount.stripe_account_id,
          url: accountLink.url,
          onboarding_completed: existingAccount.onboarding_completed
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
      );
    } catch (stripeError: any) {
      logStep("ERROR: Failed to create account link", { 
        error: stripeError.message,
        code: stripeError.code,
        accountId: existingAccount.stripe_account_id 
      });
      throw new Error(`Failed to create Stripe account link: ${stripeError.message}`);
    }

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorStack = error instanceof Error ? error.stack : undefined;
    
    logStep("ERROR in stripe-account-link", { 
      message: errorMessage,
      stack: errorStack,
      type: error instanceof Error ? error.constructor.name : typeof error
    });
    
    return new Response(
      JSON.stringify({ 
        error: errorMessage,
        details: errorStack,
        timestamp: new Date().toISOString()
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});