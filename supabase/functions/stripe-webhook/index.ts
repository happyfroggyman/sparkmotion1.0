import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[STRIPE-WEBHOOK] ${step}${detailsStr}`);
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logStep("Webhook function started");

    // Get Stripe secret key
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) {
      throw new Error("STRIPE_SECRET_KEY is not set");
    }

    // Get webhook secret
    const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
    if (!webhookSecret) {
      throw new Error("STRIPE_WEBHOOK_SECRET is not set");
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

    // Get the Stripe signature
    const sig = req.headers.get('stripe-signature');
    if (!sig) {
      throw new Error('No Stripe signature found');
    }

    // Get the raw body
    const body = await req.text();
    logStep("Received webhook", { bodyLength: body.length });

    // Verify the webhook signature
    let event;
    try {
      event = stripe.webhooks.constructEvent(body, sig, webhookSecret);
      logStep("Webhook signature verified", { eventType: event.type, eventId: event.id });
    } catch (err) {
      logStep("Webhook signature verification failed", { error: err.message });
      return new Response(`Webhook Error: ${err.message}`, { 
        status: 400,
        headers: corsHeaders 
      });
    }

    // Handle the event
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.supabase_user_id;
      const gymId = session.metadata?.gym_id;
      const subscriptionId = session.subscription as string;

      logStep("Processing checkout.session.completed", { 
        sessionId: session.id,
        userId, 
        gymId,
        subscriptionId 
      });

      if (!userId || !gymId) {
        logStep("Missing required metadata", { userId, gymId });
        return new Response('Missing required metadata in session', { 
          status: 400,
          headers: corsHeaders 
        });
      }

      // Verify user exists and get gym_id if not in metadata
      const { data: userData, error: userError } = await supabaseAdmin
        .from("users")
        .select("gym_id")
        .eq("id", userId)
        .single();

      if (userError) {
        logStep("Error fetching user", { userId, error: userError.message });
        return new Response('User not found', { 
          status: 400,
          headers: corsHeaders 
        });
      }

      const finalGymId = gymId || userData.gym_id;
      if (!finalGymId) {
        logStep("No gym_id available", { userId, gymId, userGymId: userData.gym_id });
        return new Response('No gym_id available', { 
          status: 400,
          headers: corsHeaders 
        });
      }

      // Create or update subscription record
      const subscriptionData = {
        user_id: userId,
        gym_id: finalGymId,
        stripe_subscription_id: subscriptionId,
        status: 'active',
        plan: 'monthly',
      };

      logStep("Upserting subscription", subscriptionData);

      const { error: upsertError } = await supabaseAdmin
        .from('subscriptions')
        .upsert(subscriptionData, { 
          onConflict: 'user_id,gym_id',
          ignoreDuplicates: false 
        });

      if (upsertError) {
        logStep("Error upserting subscription", { error: upsertError.message });
        return new Response('Error updating subscription', { 
          status: 500,
          headers: corsHeaders 
        });
      }

      logStep("Subscription updated successfully", { userId, subscriptionId });
    }

    // Handle Connect account updates (onboarding completion)
    if (event.type === 'account.updated') {
      const account = event.data.object as Stripe.Account;
      
      logStep("Processing account.updated", { 
        accountId: account.id,
        chargesEnabled: account.charges_enabled,
        payoutsEnabled: account.payouts_enabled,
        detailsSubmitted: account.details_submitted
      });

      // Find the gym associated with this Stripe account
      const { data: gymStripeAccount, error: lookupError } = await supabaseAdmin
        .from('gym_stripe_accounts')
        .select('gym_id')
        .eq('stripe_account_id', account.id)
        .single();

      if (lookupError || !gymStripeAccount) {
        logStep("Stripe account not found in database", { accountId: account.id });
        return new Response('Stripe account not found', { 
          status: 404,
          headers: corsHeaders 
        });
      }

      // Update the account status
      const updateData = {
        account_status: account.charges_enabled ? 'active' : 'pending',
        onboarding_completed: account.details_submitted || false,
        payouts_enabled: account.payouts_enabled || false,
        updated_at: new Date().toISOString()
      };

      logStep("Updating gym_stripe_accounts", updateData);

      const { error: updateError } = await supabaseAdmin
        .from('gym_stripe_accounts')
        .update(updateData)
        .eq('stripe_account_id', account.id);

      if (updateError) {
        logStep("Error updating gym stripe account", { error: updateError.message });
        return new Response('Error updating account', { 
          status: 500,
          headers: corsHeaders 
        });
      }

      logStep("Gym Stripe account updated successfully", { 
        accountId: account.id,
        gymId: gymStripeAccount.gym_id 
      });
    }

    return new Response('Webhook received', { 
      status: 200,
      headers: corsHeaders 
    });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR in stripe-webhook", { message: errorMessage });
    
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