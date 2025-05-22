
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
    console.log("Starting connect-stripe function execution");
    
    // Get the gym ID from the request
    let body;
    try {
      body = await req.json();
      console.log("Request body received:", { gymId: body.gymId ? "exists" : "missing" });
    } catch (e) {
      console.error("Failed to parse request JSON:", e);
      return new Response(
        JSON.stringify({ error: "Invalid JSON in request body" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
      );
    }
    
    const { gymId } = body;
    
    if (!gymId) {
      console.error("No gym ID provided in request");
      return new Response(
        JSON.stringify({ error: "No gym ID provided" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
      );
    }

    // Initialize Stripe with your secret key
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) {
      console.error("STRIPE_SECRET_KEY environment variable is not set");
      return new Response(
        JSON.stringify({ error: "Stripe configuration missing" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
      );
    }
    
    const stripe = new Stripe(stripeKey, {
      apiVersion: "2023-10-16",
    });

    // Create Supabase admin client
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    
    if (!supabaseUrl || !supabaseServiceKey) {
      console.error("Supabase environment variables are not set properly");
      return new Response(
        JSON.stringify({ error: "Supabase configuration missing" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, { 
      auth: { persistSession: false } 
    });

    // Get the current user's information from the authorization header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      console.error("Missing authorization header");
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 401 }
      );
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);
    
    if (authError || !user) {
      console.error("Auth error:", authError?.message || "User not authenticated");
      return new Response(
        JSON.stringify({ error: authError?.message || "User not authenticated" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 401 }
      );
    }

    // Check if the user has permission to connect Stripe for this gym
    const { data: userData, error: userError } = await supabaseAdmin
      .from("users")
      .select("role, gym_id")
      .eq("id", user.id)
      .single();
    
    if (userError || !userData) {
      console.error("User lookup error:", userError?.message || "User not found");
      return new Response(
        JSON.stringify({ error: "User not found or has no permissions" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 403 }
      );
    }

    if (userData.role !== "admin" || userData.gym_id !== gymId) {
      console.error("Permission error: User doesn't have admin role or gym_id doesn't match");
      return new Response(
        JSON.stringify({ error: "User does not have permission to connect Stripe for this gym" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 403 }
      );
    }

    // Get gym information
    const { data: gymData, error: gymError } = await supabaseAdmin
      .from("gyms")
      .select("name, stripe_account_id")
      .eq("id", gymId)
      .single();
    
    if (gymError || !gymData) {
      console.error("Gym lookup error:", gymError?.message || "Gym not found");
      return new Response(
        JSON.stringify({ error: "Gym not found" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 404 }
      );
    }

    // If the gym already has a Stripe account, return the account link
    let accountId = gymData.stripe_account_id;
    
    if (!accountId) {
      // Create a new Stripe Connect account
      try {
        console.log("Creating new Stripe account for gym:", gymId);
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
        console.log("Created Stripe account:", accountId);
        
        // Update the gym record with the new Stripe account ID
        const { error: updateError } = await supabaseAdmin
          .from("gyms")
          .update({ stripe_account_id: accountId })
          .eq("id", gymId);
        
        if (updateError) {
          console.error("Failed to update gym with Stripe account ID:", updateError);
          return new Response(
            JSON.stringify({ error: "Failed to update gym with Stripe account ID" }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
          );
        }
      } catch (stripeError) {
        console.error("Stripe account creation error:", stripeError);
        return new Response(
          JSON.stringify({ error: `Stripe account creation failed: ${stripeError.message}` }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
        );
      }
    }

    // Create an account link to onboard the user to Stripe Connect
    try {
      const origin = req.headers.get("origin") || "http://localhost:3000";
      console.log("Creating account link for Stripe account:", accountId);
      console.log("Using origin:", origin);
      
      const accountLink = await stripe.accountLinks.create({
        account: accountId,
        refresh_url: `${origin}/classes?tab=payment`,
        return_url: `${origin}/classes?tab=payment&stripe_success=true`,
        type: "account_onboarding",
      });

      console.log("Successfully created account link");
      
      // Return the account link
      return new Response(
        JSON.stringify({ url: accountLink.url }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
      );
    } catch (stripeLinkError) {
      console.error("Stripe account link creation error:", stripeLinkError);
      return new Response(
        JSON.stringify({ error: `Failed to create Stripe account link: ${stripeLinkError.message}` }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
      );
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("Stripe Connect error:", errorMessage);
    
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
    );
  }
});
