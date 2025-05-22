
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get the gym ID from the request
    const { gymId } = await req.json();
    
    if (!gymId) {
      throw new Error("No gym ID provided");
    }

    // Initialize Stripe with your secret key
    const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
      apiVersion: "2023-10-16",
    });

    // Create Supabase admin client
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    // Get the current user's information from the authorization header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("Missing authorization header");
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);
    
    if (authError || !user) {
      throw new Error(authError?.message || "User not authenticated");
    }

    // Check if the user has permission to connect Stripe for this gym
    const { data: userData, error: userError } = await supabaseAdmin
      .from("users")
      .select("role, gym_id")
      .eq("id", user.id)
      .single();
    
    if (userError || !userData) {
      throw new Error("User not found or has no permissions");
    }

    if (userData.role !== "admin" || userData.gym_id !== gymId) {
      throw new Error("User does not have permission to connect Stripe for this gym");
    }

    // Get gym information
    const { data: gymData, error: gymError } = await supabaseAdmin
      .from("gyms")
      .select("name, stripe_account_id")
      .eq("id", gymId)
      .single();
    
    if (gymError || !gymData) {
      throw new Error("Gym not found");
    }

    // If the gym already has a Stripe account, return the account link
    let accountId = gymData.stripe_account_id;
    
    if (!accountId) {
      // Create a new Stripe Connect account
      const account = await stripe.accounts.create({
        type: "standard",
        email: user.email,
        business_type: "company",
        company: {
          name: gymData.name,
        },
        metadata: {
          gym_id: gymId,
        },
      });
      
      accountId = account.id;
      
      // Update the gym record with the new Stripe account ID
      const { error: updateError } = await supabaseAdmin
        .from("gyms")
        .update({ stripe_account_id: accountId })
        .eq("id", gymId);
      
      if (updateError) {
        throw new Error("Failed to update gym with Stripe account ID");
      }
    }

    // Create an account link to onboard the user to Stripe Connect
    const accountLink = await stripe.accountLinks.create({
      account: accountId,
      refresh_url: `${req.headers.get("origin")}/classes?tab=payment`,
      return_url: `${req.headers.get("origin")}/classes?tab=payment&stripe_success=true`,
      type: "account_onboarding",
    });

    // Return the account link
    return new Response(JSON.stringify({ url: accountLink.url }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("Stripe Connect error:", errorMessage);
    
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
