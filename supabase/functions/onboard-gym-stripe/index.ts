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
    
    // Log environment variables availability (without exposing values)
    const envCheck = {
      stripeKey: !!Deno.env.get("STRIPE_SECRET_KEY"),
      supabaseUrl: !!Deno.env.get("SUPABASE_URL"),
      serviceKey: !!Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),
      appUrl: !!Deno.env.get("APP_URL")
    };
    logStep("Environment check", envCheck);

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

    // Parse request body with error handling
    let gymId, type;
    try {
      const bodyText = await req.text();
      logStep("Raw request body received", { bodyText, contentType: req.headers.get("content-type") });
      
      if (!bodyText || bodyText.trim() === '') {
        throw new Error("Empty request body");
      }
      
      const body = JSON.parse(bodyText);
      gymId = body.gymId;
      type = body.type || "custom";
      logStep("Request body parsed", { gymId, type });
    } catch (parseError) {
      logStep("ERROR: Failed to parse request body", { error: parseError.message });
      throw new Error(`Invalid JSON in request body: ${parseError.message}`);
    }

    if (!gymId || !type) {
      logStep("ERROR: Missing required parameters", { gymId, type });
      throw new Error("Missing gymId or account type");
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
    let userEmail = user?.email;
    
    // Fallback email if user email is not available
    if (!userEmail) {
      logStep("WARNING: No user email found, using fallback", { user: user ? "exists" : "null" });
      userEmail = "admin@sparkmotion.com"; // Fallback email
    }
    
    logStep("User authenticated", { userId: user?.id, email: userEmail });

    // Verify user has permission to onboard this gym
    logStep("Checking user permissions");
    const { data: userInfo, error: userInfoError } = await supabaseAdmin
      .from("users")
      .select("role, gym_id, email")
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
      throw new Error("User does not have permission to onboard this gym");
    }

    // Get gym information
    logStep("Fetching gym information");
    const { data: gymData, error: gymError } = await supabaseAdmin
      .from("gyms")
      .select("name")
      .eq("id", gymId)
      .single();

    if (gymError) {
      logStep("ERROR: Gym query failed", { error: gymError });
      throw new Error(`Gym not found: ${gymError.message}`);
    }

    if (!gymData) {
      logStep("ERROR: No gym data found");
      throw new Error("Gym not found");
    }

    logStep("Gym data retrieved", { gymName: gymData.name });

    // Check if gym already has a Stripe account
    logStep("Checking for existing Stripe account");
    const { data: existingAccount, error: existingAccountError } = await supabaseAdmin
      .from("gym_stripe_accounts")
      .select("stripe_account_id, onboarding_completed")
      .eq("gym_id", gymId)
      .maybeSingle();

    if (existingAccountError) {
      logStep("ERROR: Failed to check existing account", { error: existingAccountError });
      throw new Error(`Failed to check existing Stripe account: ${existingAccountError.message}`);
    }

    if (existingAccount?.stripe_account_id) {
      logStep("Existing account found", { 
        accountId: existingAccount.stripe_account_id,
        onboardingCompleted: existingAccount.onboarding_completed 
      });
      
      try {
        const origin = req.headers.get("origin") || Deno.env.get("APP_URL") || "http://localhost:3000";
        logStep("Creating account link for existing account", { origin });
        
        // Create account link for existing account
        const accountLink = await stripe.accountLinks.create({
          account: existingAccount.stripe_account_id,
          refresh_url: `${origin}/classes?tab=payment`,
          return_url: `${origin}/classes?tab=payment&stripe_success=true`,
          type: "account_onboarding",
        });
        logStep("Account link created for existing account", { url: accountLink.url });

        return new Response(
          JSON.stringify({ 
            accountId: existingAccount.stripe_account_id,
            url: accountLink.url,
            existing: true 
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
        );
      } catch (stripeError: any) {
        logStep("ERROR: Failed to create account link for existing account", { 
          error: stripeError.message,
          code: stripeError.code,
          accountId: existingAccount.stripe_account_id 
        });
        throw new Error(`Failed to create Stripe account link: ${stripeError.message}`);
      }
    }

    // Create new Stripe Connect account
    logStep("Creating new Stripe account", { email: type === "express" ? "not provided" : userEmail, gymName: gymData.name, type });
    let account;
    try {
      const accountData: any = {
        type: type === "express" ? "express" : "custom",
        country: "US",
        capabilities: {
          card_payments: { requested: true },
          transfers: { requested: true },
        },
        metadata: {
          gym_id: gymId,
          created_by: user.id,
        },
      };

      // Only include email for non-Express accounts
      if (type !== "express") {
        accountData.email = userEmail;
        accountData.business_type = "company";
        accountData.company = {
          name: gymData.name,
        };
      }

      logStep("Creating Stripe account with data", { accountData: { ...accountData, email: "***" } });
      account = await stripe.accounts.create(accountData);
      logStep("Stripe account created successfully", { accountId: account.id, type: account.type });
    } catch (stripeError: any) {
      logStep("ERROR: Failed to create Stripe account", { 
        error: stripeError.message,
        code: stripeError.code,
        type: stripeError.type,
        stack: stripeError.stack
      });
      throw new Error(`Failed to create Stripe account: ${stripeError.message}`);
    }

    // Store account in gym_stripe_accounts table
    logStep("Storing account in database");
    const { error: insertError } = await supabaseAdmin
      .from("gym_stripe_accounts")
      .upsert({
        gym_id: gymId,
        stripe_account_id: account.id,
        account_status: "pending",
        onboarding_completed: false,
        payouts_enabled: false,
      });

    if (insertError) {
      logStep("ERROR: Failed to store Stripe account", { error: insertError });
      throw new Error(`Failed to store Stripe account: ${insertError.message}`);
    }
    logStep("Account stored in database successfully");

    // Create account link for onboarding
    let accountLink;
    try {
      const origin = req.headers.get("origin") || Deno.env.get("APP_URL") || "http://localhost:3000";
      logStep("Creating account link for onboarding", { origin, accountId: account.id });
      
      accountLink = await stripe.accountLinks.create({
        account: account.id,
        refresh_url: `${origin}/classes?tab=payment`,
        return_url: `${origin}/classes?tab=payment&stripe_success=true`,
        type: "account_onboarding",
      });
      logStep("Account link created successfully", { url: accountLink.url });
    } catch (stripeError: any) {
      logStep("ERROR: Failed to create account link", { 
        error: stripeError.message,
        code: stripeError.code,
        accountId: account.id 
      });
      throw new Error(`Failed to create Stripe account link: ${stripeError.message}`);
    }

    logStep("Onboarding process completed successfully");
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
    const errorStack = error instanceof Error ? error.stack : undefined;
    
    logStep("ERROR in onboard-gym-stripe", { 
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