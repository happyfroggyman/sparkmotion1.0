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

      // Fetch the full subscription from Stripe to get period info
      let stripeSubscription = null;
      if (subscriptionId) {
        try {
          stripeSubscription = await stripe.subscriptions.retrieve(subscriptionId);
          logStep("Fetched subscription from Stripe", { 
            currentPeriodStart: stripeSubscription.current_period_start,
            currentPeriodEnd: stripeSubscription.current_period_end 
          });
        } catch (stripeErr) {
          logStep("Could not fetch subscription from Stripe", { error: stripeErr.message });
        }
      }

      // Create or update subscription record
      const subscriptionData: any = {
        user_id: userId,
        gym_id: finalGymId,
        stripe_subscription_id: subscriptionId,
        status: 'active',
        plan: 'pro',
      };

      // Add period info if available
      if (stripeSubscription) {
        subscriptionData.current_period_start = new Date(stripeSubscription.current_period_start * 1000).toISOString();
        subscriptionData.current_period_end = new Date(stripeSubscription.current_period_end * 1000).toISOString();
        subscriptionData.cancel_at_period_end = stripeSubscription.cancel_at_period_end;
      }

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

    // Handle subscription created (for class subscriptions)
    if (event.type === 'customer.subscription.created') {
      const subscription = event.data.object as Stripe.Subscription;
      const enrollmentId = subscription.metadata?.enrollment_id;
      const classId = subscription.metadata?.class_id;
      const studentId = subscription.metadata?.student_id;

      logStep("Processing customer.subscription.created", { 
        subscriptionId: subscription.id,
        enrollmentId,
        classId,
        studentId,
        status: subscription.status,
        currentPeriodStart: subscription.current_period_start,
        currentPeriodEnd: subscription.current_period_end
      });

      if (enrollmentId) {
        // Update enrollment with subscription ID, status, and period info
        const { error: updateError } = await supabaseAdmin
          .from('enrollments')
          .update({
            stripe_subscription_id: subscription.id,
            payment_status: subscription.status === 'active' ? 'active' : 'pending',
            current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
            current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
            cancel_at_period_end: subscription.cancel_at_period_end,
            will_renew: !subscription.cancel_at_period_end,
          })
          .eq('id', enrollmentId);

        if (updateError) {
          logStep("Error updating enrollment with subscription", { error: updateError.message });
        } else {
          logStep("Enrollment updated with subscription and period info", { enrollmentId, subscriptionId: subscription.id });
        }
      }
    }

    // Handle subscription updated (for period renewals and cancellations)
    if (event.type === 'customer.subscription.updated') {
      const subscription = event.data.object as Stripe.Subscription;

      logStep("Processing customer.subscription.updated", { 
        subscriptionId: subscription.id,
        status: subscription.status,
        currentPeriodStart: subscription.current_period_start,
        currentPeriodEnd: subscription.current_period_end,
        cancelAtPeriodEnd: subscription.cancel_at_period_end
      });

      // First, check if this is a platform subscription (in subscriptions table)
      const { data: platformSub, error: platformError } = await supabaseAdmin
        .from('subscriptions')
        .select('id, user_id, gym_id')
        .eq('stripe_subscription_id', subscription.id)
        .single();

      if (!platformError && platformSub) {
        // Update platform subscription
        const { error: updateError } = await supabaseAdmin
          .from('subscriptions')
          .update({
            status: subscription.status === 'active' ? 'active' : subscription.status,
            current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
            current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
            cancel_at_period_end: subscription.cancel_at_period_end,
          })
          .eq('id', platformSub.id);

        if (updateError) {
          logStep("Error updating platform subscription", { error: updateError.message });
        } else {
          logStep("Platform subscription updated", { subscriptionId: platformSub.id });
        }
      }

      // Also check for enrollment subscriptions
      const { data: enrollment, error: findError } = await supabaseAdmin
        .from('enrollments')
        .select('id')
        .eq('stripe_subscription_id', subscription.id)
        .single();

      if (findError) {
        if (!platformSub) {
          logStep("Subscription not found in enrollments or subscriptions", { subscriptionId: subscription.id });
        }
      } else if (enrollment) {
        const { error: updateError } = await supabaseAdmin
          .from('enrollments')
          .update({
            payment_status: subscription.status === 'active' ? 'active' : subscription.status,
            current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
            current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
            cancel_at_period_end: subscription.cancel_at_period_end,
            will_renew: !subscription.cancel_at_period_end && subscription.status === 'active',
          })
          .eq('id', enrollment.id);

        if (updateError) {
          logStep("Error updating enrollment period info", { error: updateError.message });
        } else {
          logStep("Enrollment period info updated", { enrollmentId: enrollment.id });
        }
      }
    }

    // Handle successful invoice payment (recurring subscription payments)
    if (event.type === 'invoice.payment_succeeded') {
      const invoice = event.data.object as Stripe.Invoice;
      const subscriptionId = invoice.subscription as string;

      logStep("Processing invoice.payment_succeeded", { 
        invoiceId: invoice.id,
        subscriptionId,
        amountPaid: invoice.amount_paid
      });

      if (subscriptionId) {
        // Fetch the subscription to get updated period info
        let subscriptionData = null;
        try {
          subscriptionData = await stripe.subscriptions.retrieve(subscriptionId);
        } catch (stripeErr) {
          logStep("Could not fetch subscription from Stripe", { subscriptionId, error: stripeErr.message });
        }

        // First, check if this is a platform subscription (in subscriptions table)
        const { data: platformSub, error: platformLookupError } = await supabaseAdmin
          .from('subscriptions')
          .select('id, user_id, gym_id')
          .eq('stripe_subscription_id', subscriptionId)
          .single();

        if (!platformLookupError && platformSub && subscriptionData) {
          const { error: updateError } = await supabaseAdmin
            .from('subscriptions')
            .update({
              status: 'active',
              current_period_start: new Date(subscriptionData.current_period_start * 1000).toISOString(),
              current_period_end: new Date(subscriptionData.current_period_end * 1000).toISOString(),
              cancel_at_period_end: subscriptionData.cancel_at_period_end,
            })
            .eq('id', platformSub.id);

          if (updateError) {
            logStep("Error updating platform subscription on payment success", { error: updateError.message });
          } else {
            logStep("Platform subscription renewed successfully", { subscriptionId: platformSub.id });
          }
        }

        // Also check for enrollment subscriptions
        const { data: enrollment, error: findError } = await supabaseAdmin
          .from('enrollments')
          .select('id, payment_status')
          .eq('stripe_subscription_id', subscriptionId)
          .single();

        if (findError) {
          if (!platformSub) {
            logStep("Subscription not found in enrollments or subscriptions", { subscriptionId, error: findError.message });
          }
        } else if (enrollment) {
          // Update payment status to active and sync period info
          const updateData: any = { payment_status: 'active' };
          
          if (subscriptionData) {
            updateData.current_period_start = new Date(subscriptionData.current_period_start * 1000).toISOString();
            updateData.current_period_end = new Date(subscriptionData.current_period_end * 1000).toISOString();
            updateData.cancel_at_period_end = subscriptionData.cancel_at_period_end;
            updateData.will_renew = !subscriptionData.cancel_at_period_end;
          }

          const { error: updateError } = await supabaseAdmin
            .from('enrollments')
            .update(updateData)
            .eq('id', enrollment.id);

          if (updateError) {
            logStep("Error updating enrollment payment status", { error: updateError.message });
          } else {
            logStep("Enrollment payment status and period info updated to active", { enrollmentId: enrollment.id });
          }

          // Optionally log payment to payments table
          const gymId = invoice.metadata?.gym_id;
          if (gymId) {
            await supabaseAdmin.from('payments').insert({
              gym_id: gymId,
              amount: invoice.amount_paid / 100,
              description: `Subscription payment - ${invoice.lines.data[0]?.description || 'Class subscription'}`,
              paid: true,
              payment_date: new Date().toISOString(),
              stripe_payment_intent_id: invoice.payment_intent as string,
            });
          }
        }
      }
    }

    // Handle failed invoice payment
    if (event.type === 'invoice.payment_failed') {
      const invoice = event.data.object as Stripe.Invoice;
      const subscriptionId = invoice.subscription as string;

      logStep("Processing invoice.payment_failed", { 
        invoiceId: invoice.id,
        subscriptionId
      });

      if (subscriptionId) {
        // First, check if this is a platform subscription
        const { data: platformSub, error: platformFindError } = await supabaseAdmin
          .from('subscriptions')
          .select('id, user_id, gym_id')
          .eq('stripe_subscription_id', subscriptionId)
          .single();

        if (!platformFindError && platformSub) {
          const { error: updateError } = await supabaseAdmin
            .from('subscriptions')
            .update({ status: 'past_due' })
            .eq('id', platformSub.id);

          if (updateError) {
            logStep("Error updating platform subscription to past_due", { error: updateError.message });
          } else {
            logStep("Platform subscription marked as past_due", { subscriptionId: platformSub.id });
          }
        }

        // Also check for enrollment subscriptions
        const { data: enrollment, error: findError } = await supabaseAdmin
          .from('enrollments')
          .select('id')
          .eq('stripe_subscription_id', subscriptionId)
          .single();

        if (!findError && enrollment) {
          const { error: updateError } = await supabaseAdmin
            .from('enrollments')
            .update({ payment_status: 'payment_failed' })
            .eq('id', enrollment.id);

          if (updateError) {
            logStep("Error updating enrollment payment status to failed", { error: updateError.message });
          } else {
            logStep("Enrollment payment status updated to payment_failed", { enrollmentId: enrollment.id });
          }
        }
      }
    }

    // Handle subscription cancelled/deleted
    if (event.type === 'customer.subscription.deleted') {
      const subscription = event.data.object as Stripe.Subscription;

      logStep("Processing customer.subscription.deleted", { 
        subscriptionId: subscription.id
      });

      // First, check if this is a platform subscription
      const { data: platformSub, error: platformFindError } = await supabaseAdmin
        .from('subscriptions')
        .select('id, user_id, gym_id')
        .eq('stripe_subscription_id', subscription.id)
        .single();

      if (!platformFindError && platformSub) {
        const { error: updateError } = await supabaseAdmin
          .from('subscriptions')
          .update({ 
            status: 'cancelled',
            cancel_at_period_end: true
          })
          .eq('id', platformSub.id);

        if (updateError) {
          logStep("Error updating platform subscription to cancelled", { error: updateError.message });
        } else {
          logStep("Platform subscription marked as cancelled", { subscriptionId: platformSub.id });
        }
      }

      // Also check for enrollment subscriptions
      const { data: enrollment, error: findError } = await supabaseAdmin
        .from('enrollments')
        .select('id')
        .eq('stripe_subscription_id', subscription.id)
        .single();

      if (!findError && enrollment) {
        const { error: updateError } = await supabaseAdmin
          .from('enrollments')
          .update({ 
            payment_status: 'cancelled',
            active: false,
            drop_date: new Date().toISOString().split('T')[0],
            drop_reason: 'Subscription cancelled'
          })
          .eq('id', enrollment.id);

        if (updateError) {
          logStep("Error updating enrollment to cancelled", { error: updateError.message });
        } else {
          logStep("Enrollment marked as cancelled", { enrollmentId: enrollment.id });
        }
      }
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