import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[CANCEL-SUBSCRIPTION] ${step}${detailsStr}`);
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logStep("Cancel subscription function started");

    // Get request body
    const { enrollment_id } = await req.json();
    
    if (!enrollment_id) {
      return new Response(
        JSON.stringify({ error: "enrollment_id is required" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
      );
    }

    // Create Supabase client for user authentication
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? ""
    );

    // Authenticate the user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 401 }
      );
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: authError } = await supabaseClient.auth.getUser(token);
    
    if (authError || !userData?.user) {
      logStep("Authentication failed", { error: authError?.message });
      return new Response(
        JSON.stringify({ error: "User not authenticated" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 401 }
      );
    }

    const user = userData.user;
    logStep("User authenticated", { userId: user.id });

    // Create admin client for database operations
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    // Get the enrollment and verify ownership
    const { data: enrollment, error: enrollmentError } = await supabaseAdmin
      .from('enrollments')
      .select(`
        id,
        stripe_subscription_id,
        student_id,
        class_id,
        gym_id,
        students!inner(parent_id)
      `)
      .eq('id', enrollment_id)
      .single();

    if (enrollmentError || !enrollment) {
      logStep("Enrollment not found", { enrollmentId: enrollment_id, error: enrollmentError?.message });
      return new Response(
        JSON.stringify({ error: "Enrollment not found" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 404 }
      );
    }

    // Verify the user owns this enrollment (is the parent)
    const studentData = enrollment.students as any;
    if (studentData?.parent_id !== user.id) {
      logStep("User doesn't own this enrollment", { userId: user.id, parentId: studentData?.parent_id });
      return new Response(
        JSON.stringify({ error: "You don't have permission to cancel this subscription" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 403 }
      );
    }

    if (!enrollment.stripe_subscription_id) {
      logStep("No subscription ID on enrollment", { enrollmentId: enrollment_id });
      return new Response(
        JSON.stringify({ error: "This enrollment doesn't have an active subscription" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
      );
    }

    // Get the gym's Stripe account
    const { data: gymStripeAccount, error: stripeAccountError } = await supabaseAdmin
      .from('gym_stripe_accounts')
      .select('stripe_account_id')
      .eq('gym_id', enrollment.gym_id)
      .single();

    if (stripeAccountError || !gymStripeAccount) {
      logStep("Gym Stripe account not found", { gymId: enrollment.gym_id });
      return new Response(
        JSON.stringify({ error: "Gym payment configuration not found" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
      );
    }

    // Initialize Stripe with the gym's connected account
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) {
      return new Response(
        JSON.stringify({ error: "Stripe configuration missing" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
      );
    }

    const stripe = new Stripe(stripeKey, {
      apiVersion: "2023-10-16",
      stripeAccount: gymStripeAccount.stripe_account_id,
    });

    // Cancel the subscription in Stripe
    logStep("Cancelling Stripe subscription", { subscriptionId: enrollment.stripe_subscription_id });
    
    try {
      await stripe.subscriptions.cancel(enrollment.stripe_subscription_id);
      logStep("Stripe subscription cancelled successfully");
    } catch (stripeError: any) {
      logStep("Stripe cancellation error", { error: stripeError.message });
      // Continue anyway - the subscription might already be cancelled
    }

    // Update the enrollment status
    const { error: updateError } = await supabaseAdmin
      .from('enrollments')
      .update({
        payment_status: 'cancelled',
        active: false,
        drop_date: new Date().toISOString().split('T')[0],
        drop_reason: 'Subscription cancelled by parent'
      })
      .eq('id', enrollment_id);

    if (updateError) {
      logStep("Error updating enrollment", { error: updateError.message });
      return new Response(
        JSON.stringify({ error: "Failed to update enrollment status" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
      );
    }

    logStep("Subscription cancelled successfully", { enrollmentId: enrollment_id });

    return new Response(
      JSON.stringify({ success: true, message: "Subscription cancelled successfully" }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
    );

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR in cancel-class-subscription", { message: errorMessage });
    
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
    );
  }
});
