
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
    console.log("Starting create-checkout function execution");
    
    // Create Supabase client using the anon key for authentication
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? ""
    );

    // Get request data
    let body;
    try {
      body = await req.json();
      console.log("Request body received:", { hasItems: !!body.items });
    } catch (e) {
      console.error("Failed to parse request JSON:", e);
      return new Response(
        JSON.stringify({ error: "Invalid JSON in request body" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
      );
    }
    
    const { items, origin: bodyOrigin, is_mobile } = body;
    
    if (!items || !Array.isArray(items) || items.length === 0) {
      console.error("No items provided in request");
      return new Response(
        JSON.stringify({ error: "No items provided for checkout" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
      );
    }

    // Separate subscription items from one-time payment items
    const subscriptionItems = items.filter((item: any) => item.is_subscription);
    const oneTimeItems = items.filter((item: any) => !item.is_subscription);
    
    console.log("Subscription items:", subscriptionItems.length);
    console.log("One-time items:", oneTimeItems.length);
    
    // If ALL items are subscriptions, redirect to subscription flow
    if (subscriptionItems.length > 0 && oneTimeItems.length === 0) {
      console.log("All items are subscriptions - client should call create-class-subscription instead");
      return new Response(
        JSON.stringify({ 
          error: "Subscription items detected. Please use the subscription checkout flow.",
          use_subscription_flow: true,
          subscription_items: subscriptionItems
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
      );
    }
    
    // If mixed items, handle one-time items here and warn about subscriptions
    if (subscriptionItems.length > 0) {
      console.log("Mixed cart detected - processing only one-time items, subscriptions need separate handling");
    }

    // Validate that classes have student selections
    for (const item of items) {
      if (item.type === 'class' && !item.studentId) {
        console.error("Missing studentId for class item:", item);
        return new Response(
          JSON.stringify({ error: `A student must be selected for class: ${item.name}` }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
        );
      }
    }

    // Authenticate the user - add more robust error handling
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      console.error("Missing authorization header");
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 401 }
      );
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: authError } = await supabaseClient.auth.getUser(token);
    
    if (authError) {
      console.error("Auth error:", authError.message);
      return new Response(
        JSON.stringify({ error: authError.message }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 401 }
      );
    }
    
    if (!userData || !userData.user) {
      console.error("No user data returned after authentication");
      return new Response(
        JSON.stringify({ error: "User not authenticated" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 401 }
      );
    }

    const user = userData.user;
    console.log("User authenticated:", user.id);
    
    // Create Supabase client with service role key for admin operations
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );
    
    // Get the user's gym_id and gym slug
    const { data: userProfile, error: profileError } = await supabaseAdmin
      .from("users")
      .select("gym_id")
      .eq("id", user.id)
      .single();

    if (profileError || !userProfile?.gym_id) {
      console.error("Error fetching user profile:", profileError);
      return new Response(
        JSON.stringify({ error: "User gym not found" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
      );
    }

    const gymId = userProfile.gym_id;
    console.log("User gym_id:", gymId);

    // Get gym slug for redirect URLs
    const { data: gymData, error: gymError } = await supabaseAdmin
      .from("gyms")
      .select("slug")
      .eq("id", gymId)
      .single();

    const gymSlug = gymData?.slug;
    const headerOrigin = req.headers.get("origin");
    const origin = headerOrigin || bodyOrigin || "";
    const isPortalSubdomain = origin.includes("portal.");
    
    // Construct redirect base path based on context
    const redirectBasePath = isPortalSubdomain && gymSlug ? `/${gymSlug}` : "/parent-portal";
    console.log("Origin resolution:", { headerOrigin, bodyOrigin, finalOrigin: origin, redirectBasePath, isPortalSubdomain });

    // Fetch the gym's Stripe connected account
    const { data: gymStripeAccount, error: stripeAccountError } = await supabaseAdmin
      .from("gym_stripe_accounts")
      .select("stripe_account_id, onboarding_completed, account_status")
      .eq("gym_id", gymId)
      .single();

    if (stripeAccountError || !gymStripeAccount) {
      console.error("Gym has no Stripe account:", stripeAccountError);
      return new Response(
        JSON.stringify({ error: "Gym has not set up payment processing. Please contact your gym administrator." }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
      );
    }

    if (!gymStripeAccount.onboarding_completed) {
      console.error("Gym Stripe onboarding not completed");
      return new Response(
        JSON.stringify({ error: "Gym payment processing setup is incomplete. Please contact your gym administrator." }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
      );
    }

    console.log("Using gym Stripe account:", gymStripeAccount.stripe_account_id);
    
    // Initialize Stripe with the gym's connected account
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
      stripeAccount: gymStripeAccount.stripe_account_id, // Charge directly to gym's account
    });

    // Check if a Stripe customer record exists for this user
    const customers = await stripe.customers.list({ email: user.email, limit: 1 });
    let customerId;
    if (customers.data.length > 0) {
      customerId = customers.data[0].id;
      console.log("Found existing customer:", customerId);
    } else {
      console.log("No existing customer found for email:", user.email);
    }

    // Create line items for checkout (only one-time items)
    const lineItems = [];
    
    // Track items to check for registration fees
    const classItems = oneTimeItems.filter(item => item.type === 'class');
    
    // Process only one-time items (not subscriptions)
    for (const item of oneTimeItems) {
      lineItems.push({
        price_data: {
          currency: "usd",
          product_data: { name: item.name },
          unit_amount: Math.round(item.price * 100), // Convert to cents
        },
        quantity: 1,
      });
    }

    // Check for registration fees needed
    for (const classItem of classItems) {
      if (!classItem.studentId) continue;
      
      // Get class details to check for registration fee
      const { data: classData, error: classError } = await supabaseAdmin
        .from('classes')
        .select('registration_fee, registration_fee_required, registration_fee_description')
        .eq('id', classItem.id)
        .single();
        
      if (classError) {
        console.error('Error fetching class data:', classError);
        continue;
      }
      
      if (classData.registration_fee_required && classData.registration_fee > 0) {
        // Check if student has already paid registration fee for this class
        const { data: existingReg, error: regError } = await supabaseAdmin
          .from('student_class_registrations')
          .select('id')
          .eq('student_id', classItem.studentId)
          .eq('class_id', classItem.id)
          .single();
          
        if (regError && regError.code !== 'PGRST116') { // PGRST116 is "not found"
          console.error('Error checking existing registration:', regError);
          continue;
        }
        
        // If no existing registration, add registration fee to line items
        if (!existingReg) {
          lineItems.push({
            price_data: {
              currency: "usd",
              product_data: { 
                name: `Registration Fee - ${classItem.name}`,
                description: classData.registration_fee_description || 'One-time registration fee'
              },
              unit_amount: Math.round(classData.registration_fee * 100),
            },
            quantity: 1,
          });
        }
      }
    }

    console.log("Creating checkout session with", lineItems.length, "items");

    // Calculate total amount (including potential registration fees)
    const totalAmount = lineItems.reduce((sum, item) => sum + item.price_data.unit_amount, 0);
    
    // Calculate platform fee (5%)
    const platformFeeAmount = Math.round(totalAmount * 0.05);
    console.log(`Total amount: $${totalAmount / 100}, Platform fee (5%): $${platformFeeAmount / 100}`);

    // Create metadata with class-student mappings (for debugging/fallback)
    const classStudentMap: { [key: string]: string } = {};
    const paymentPlanMap: { [key: string]: string } = {};
    items.forEach((item: { id: string; type: string; studentId?: string; payment_plan?: string }) => {
      if (item.type === 'class' && item.studentId) {
        classStudentMap[item.id] = item.studentId;
        if (item.payment_plan) {
          paymentPlanMap[`${item.id}_${item.studentId}`] = item.payment_plan;
        }
      }
    });

    console.log("Class-student map to be set in metadata:", classStudentMap);
    console.log("Payment plan map:", paymentPlanMap);
    const classStudentMapStr = JSON.stringify(classStudentMap);
    const paymentPlanMapStr = JSON.stringify(paymentPlanMap);
    console.log("Class-student map string length:", classStudentMapStr.length);

    // Generate enrollment token for secure mobile enrollment finalization
    const enrollmentToken = crypto.randomUUID();
    console.log("Generated enrollment token for session");

    // Create a one-time payment session with platform fee
    // Add mobile parameter and enrollment token to URLs if request came from mobile app
    const mobileParam = is_mobile ? '&mobile=true' : '';
    const tokenParam = `&token=${enrollmentToken}`;
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      customer_email: customerId ? undefined : user.email,
      line_items: lineItems,
      mode: "payment",
      payment_intent_data: {
        application_fee_amount: platformFeeAmount, // 5% platform fee
      },
      success_url: `${origin}/payment-success?session_id={CHECKOUT_SESSION_ID}${tokenParam}${mobileParam}`,
      cancel_url: `${origin}${redirectBasePath}?tab=classes${mobileParam}`,
      metadata: {
        user_id: user.id,
        gym_id: gymId,
        class_student_map: classStudentMapStr,
        payment_plan_map: paymentPlanMapStr,
      },
    });

    console.log("Created checkout session:", session.id);
    console.log("Session metadata set:", session.metadata);

    // Record the order in the database
    await supabaseAdmin.from("orders").insert({
      user_id: user.id,
      gym_id: gymId,
      stripe_session_id: session.id,
      amount_total: Math.round(totalAmount),
      status: "pending",
      created_at: new Date().toISOString(),
    });

    console.log("Order recorded successfully");

    // Store class-student mappings in pending_enrollments table for reliable processing
    // Only for one-time payment items (subscriptions are handled separately)
    for (const item of oneTimeItems) {
      if (item.type === 'class' && item.studentId) {
        const enrollmentData = {
          session_id: session.id,
          class_id: item.id,
          student_id: item.studentId,
          gym_id: gymId,
          parent_id: user.id,
          enrollment_token: enrollmentToken,
        };
        
        console.log("Inserting into pending_enrollments:", enrollmentData);

        const { error: pendingError } = await supabaseAdmin
          .from("pending_enrollments")
          .insert(enrollmentData);

        if (pendingError) {
          console.error("Error saving to pending_enrollments:", pendingError);
          return new Response(
            JSON.stringify({ error: "Failed to save pending enrollments: " + pendingError.message }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
          );
        }

        console.log(`Saved pending enrollment: session=${session.id}, class=${item.id}, student=${item.studentId}, gym=${gymId}`);

        // Verify the insert by fetching the entry
        const { data: verifyData, error: verifyError } = await supabaseAdmin
          .from("pending_enrollments")
          .select("*")
          .eq("session_id", session.id)
          .eq("class_id", item.id);

        if (verifyError) {
          console.error("Error verifying pending_enrollments insert:", verifyError);
        } else {
          console.log("Verified pending_enrollments entry:", verifyData);
        }
      }
    }

    // Return the checkout URL
    return new Response(JSON.stringify({ url: session.url }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("Checkout error:", errorMessage);
    
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
