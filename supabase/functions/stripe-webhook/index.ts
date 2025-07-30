import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[STRIPE-WEBHOOK] ${step}${detailsStr}`);
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logStep("Webhook received");

    const stripeKey = Deno.env.get('STRIPE_SECRET_KEY');
    const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET');
    
    if (!stripeKey) throw new Error('STRIPE_SECRET_KEY not found');
    if (!webhookSecret) throw new Error('STRIPE_WEBHOOK_SECRET not found');

    const stripe = new Stripe(stripeKey, { apiVersion: '2023-10-16' });
    
    // Initialize Supabase client with service role key
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      { auth: { persistSession: false } }
    );

    const body = await req.text();
    const sig = req.headers.get('stripe-signature');
    
    if (!sig) throw new Error('No Stripe signature found');

    logStep("Constructing webhook event");
    let event;
    try {
      event = stripe.webhooks.constructEvent(body, sig, webhookSecret);
    } catch (err) {
      logStep("Webhook signature verification failed", { error: err.message });
      return new Response(`Webhook Error: ${err.message}`, { 
        status: 400,
        headers: corsHeaders 
      });
    }

    logStep("Processing event", { type: event.type, id: event.id });

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.client_reference_id;
      const subscriptionId = session.subscription as string;

      logStep("Processing checkout session completed", { 
        userId, 
        subscriptionId, 
        sessionId: session.id 
      });

      if (!userId) {
        logStep("No client_reference_id found in session");
        return new Response('No user ID found in session', { 
          status: 400,
          headers: corsHeaders 
        });
      }

      // Get user's gym_id
      const { data: userData, error: userError } = await supabaseClient
        .from('users')
        .select('gym_id')
        .eq('id', userId)
        .single();

      if (userError) {
        logStep("Error fetching user data", { error: userError });
        return new Response('Error fetching user data', { 
          status: 500,
          headers: corsHeaders 
        });
      }

      if (!userData?.gym_id) {
        logStep("No gym_id found for user", { userId });
        return new Response('No gym found for user', { 
          status: 400,
          headers: corsHeaders 
        });
      }

      // Upsert subscription
      const subscriptionData = {
        user_id: userId,
        gym_id: userData.gym_id,
        stripe_subscription_id: subscriptionId,
        status: 'active',
        updated_at: new Date().toISOString()
      };

      logStep("Upserting subscription", subscriptionData);

      const { error: subscriptionError } = await supabaseClient
        .from('subscriptions')
        .upsert(subscriptionData, { 
          onConflict: 'user_id',
          ignoreDuplicates: false 
        });

      if (subscriptionError) {
        logStep("Error upserting subscription", { error: subscriptionError });
        return new Response('Error updating subscription', { 
          status: 500,
          headers: corsHeaders 
        });
      }

      logStep("Subscription successfully recorded", { userId, subscriptionId });
    }

    return new Response('Webhook processed successfully', { 
      status: 200,
      headers: corsHeaders 
    });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("Webhook processing failed", { error: errorMessage });
    return new Response(`Webhook Error: ${errorMessage}`, { 
      status: 500,
      headers: corsHeaders 
    });
  }
});