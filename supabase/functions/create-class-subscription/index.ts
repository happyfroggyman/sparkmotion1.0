import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[CREATE-CLASS-SUBSCRIPTION] ${step}${detailsStr}`);
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logStep("Function started");

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? ""
    );

    const body = await req.json();
    const { class_id, student_id, payment_plan, gym_id, origin: bodyOrigin, is_mobile } = body;

    logStep("Request received", { class_id, student_id, payment_plan, gym_id, bodyOrigin });

    if (!class_id || !student_id || !payment_plan || !gym_id) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
      );
    }

    // Authenticate user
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
      return new Response(
        JSON.stringify({ error: "User not authenticated" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 401 }
      );
    }

    const user = userData.user;
    logStep("User authenticated", { userId: user.id });

    // Create admin client
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    // Get class details with payment plans
    const { data: classData, error: classError } = await supabaseAdmin
      .from("classes")
      .select("name, price, payment_plans")
      .eq("id", class_id)
      .single();

    if (classError || !classData) {
      logStep("Class not found", { error: classError });
      return new Response(
        JSON.stringify({ error: "Class not found" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 404 }
      );
    }

    // Find the selected payment plan
    const plans = classData.payment_plans || [];
    const selectedPlan = plans.find((p: any) => p.frequency === payment_plan);
    
    if (!selectedPlan) {
      return new Response(
        JSON.stringify({ error: "Invalid payment plan selected" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
      );
    }

    logStep("Payment plan found", { plan: selectedPlan });

    // Get gym's Stripe account
    const { data: gymStripeAccount, error: stripeAccountError } = await supabaseAdmin
      .from("gym_stripe_accounts")
      .select("stripe_account_id, onboarding_completed")
      .eq("gym_id", gym_id)
      .single();

    if (stripeAccountError || !gymStripeAccount?.onboarding_completed) {
      return new Response(
        JSON.stringify({ error: "Gym payment processing not set up" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
      );
    }

    // Get gym slug and billing settings for redirect URLs
    const { data: gymData } = await supabaseAdmin
      .from("gyms")
      .select("slug, billing_anchor_enabled, billing_anchor_day")
      .eq("id", gym_id)
      .single();

    const gymSlug = gymData?.slug;
    const headerOrigin = req.headers.get("origin");
    const origin = headerOrigin || bodyOrigin || "";
    const isPortalSubdomain = origin.includes("portal.");
    
    // Construct redirect base path based on context
    const redirectBasePath = isPortalSubdomain && gymSlug ? `/${gymSlug}` : "/parent-portal";
    logStep("Redirect configuration", { headerOrigin, bodyOrigin, finalOrigin: origin, redirectBasePath, isPortalSubdomain, gymSlug });
    logStep("Billing anchor settings", { 
      billing_anchor_enabled: gymData?.billing_anchor_enabled, 
      billing_anchor_day: gymData?.billing_anchor_day 
    });

    // Initialize Stripe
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

    // Calculate price with discounts
    let price = selectedPlan.price || classData.price;
    if (selectedPlan.discount_percentage) {
      price = price * (1 - selectedPlan.discount_percentage / 100);
    } else if (selectedPlan.discount_fixed) {
      price = Math.max(0, price - selectedPlan.discount_fixed);
    }
    price = Math.round(price * 100); // Convert to cents

    // Determine billing interval
    const intervalMap: Record<string, { interval: 'month' | 'year', interval_count: number }> = {
      'monthly': { interval: 'month', interval_count: 1 },
      'bi-monthly': { interval: 'month', interval_count: 2 },
    };

    const billingInterval = intervalMap[payment_plan];
    if (!billingInterval) {
      // Not a recurring plan, redirect to one-time payment
      return new Response(
        JSON.stringify({ error: "This plan requires one-time payment, not subscription" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
      );
    }

    // Get or create customer
    const customers = await stripe.customers.list({ email: user.email, limit: 1 });
    let customerId;
    if (customers.data.length > 0) {
      customerId = customers.data[0].id;
    } else {
      const newCustomer = await stripe.customers.create({
        email: user.email,
        metadata: { user_id: user.id, gym_id: gym_id }
      });
      customerId = newCustomer.id;
    }

    logStep("Customer ready", { customerId });

    // Create a product for the class
    const product = await stripe.products.create({
      name: `${classData.name} - ${selectedPlan.frequency} subscription`,
      metadata: { class_id, gym_id }
    });

    // Create a price
    const stripePrice = await stripe.prices.create({
      unit_amount: price,
      currency: 'usd',
      recurring: billingInterval,
      product: product.id,
    });

    logStep("Stripe product and price created", { productId: product.id, priceId: stripePrice.id });

    // Create checkout session for subscription
    const platformFeePercent = 0.05; // 5%
    
    // Generate enrollment token for secure mobile enrollment finalization
    const enrollmentToken = crypto.randomUUID();
    logStep("Generated enrollment token for session");
    
    // Add mobile parameter and enrollment token to URLs if request came from mobile app
    const mobileParam = is_mobile ? '&mobile=true' : '';
    const tokenParam = `&token=${enrollmentToken}`;
    
    // Helper function to calculate next billing anchor date
    const calculateNextAnchorDate = (anchorDay: number): number => {
      const now = new Date();
      const currentDay = now.getDate();
      
      let anchorDate = new Date(now.getFullYear(), now.getMonth(), anchorDay);
      
      // If anchor day has passed this month, use next month
      if (currentDay >= anchorDay) {
        anchorDate = new Date(now.getFullYear(), now.getMonth() + 1, anchorDay);
      }
      
      return Math.floor(anchorDate.getTime() / 1000);
    };

    // Build subscription data with optional billing anchor
    const subscriptionData: any = {
      application_fee_percent: platformFeePercent * 100,
      metadata: {
        class_id,
        student_id,
        gym_id,
        user_id: user.id,
        payment_plan,
      },
    };

    // Apply synchronized billing if enabled for the gym
    if (gymData?.billing_anchor_enabled && gymData?.billing_anchor_day) {
      const anchorTimestamp = calculateNextAnchorDate(gymData.billing_anchor_day);
      subscriptionData.billing_cycle_anchor = anchorTimestamp;
      subscriptionData.proration_behavior = 'create_prorations';
      logStep("Applying synchronized billing", { 
        anchorDay: gymData.billing_anchor_day, 
        anchorTimestamp,
        anchorDate: new Date(anchorTimestamp * 1000).toISOString()
      });
    }
    
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      line_items: [{
        price: stripePrice.id,
        quantity: 1,
      }],
      mode: 'subscription',
      subscription_data: subscriptionData,
      success_url: `${origin}/payment-success?session_id={CHECKOUT_SESSION_ID}${tokenParam}${mobileParam}`,
      cancel_url: `${origin}${redirectBasePath}?tab=classes${mobileParam}`,
      metadata: {
        class_id,
        student_id,
        gym_id,
        user_id: user.id,
        payment_plan,
        type: 'class_subscription',
      },
    });

    logStep("Checkout session created", { sessionId: session.id });

    // Store pending enrollment with token
    const { error: pendingError } = await supabaseAdmin
      .from("pending_enrollments")
      .insert({
        session_id: session.id,
        class_id,
        student_id,
        gym_id,
        parent_id: user.id,
        enrollment_token: enrollmentToken,
      });

    if (pendingError) {
      logStep("Error saving pending enrollment", { error: pendingError });
    }

    return new Response(
      JSON.stringify({ url: session.url }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
    );

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR", { message: errorMessage });
    
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
    );
  }
});
