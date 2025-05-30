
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
    console.log("Starting verify-payment function execution");
    
    // Create Supabase client with service role key
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    // Get request data
    let body;
    try {
      body = await req.json();
      console.log("Request body received:", { hasSessionId: !!body.sessionId });
    } catch (e) {
      console.error("Failed to parse request JSON:", e);
      return new Response(
        JSON.stringify({ error: "Invalid JSON in request body" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
      );
    }
    
    const { sessionId } = body;
    
    if (!sessionId) {
      console.error("No session ID provided");
      return new Response(
        JSON.stringify({ error: "Session ID is required" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
      );
    }

    // Initialize Stripe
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

    // Retrieve the checkout session from Stripe
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    console.log("Retrieved session:", session.id, "status:", session.payment_status);

    if (session.payment_status === "paid") {
      const userId = session.metadata?.user_id;
      const gymId = session.metadata?.gym_id;
      const classStudentMapRaw = session.metadata?.class_student_map;

      if (!userId || !gymId) {
        console.error("Missing required metadata");
        return new Response(
          JSON.stringify({ error: "Missing required metadata" }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
        );
      }

      // Update the order status to completed
      const { error: orderUpdateError } = await supabaseAdmin
        .from("orders")
        .update({ status: "completed" })
        .eq("stripe_session_id", sessionId);

      if (orderUpdateError) {
        console.error("Error updating order:", orderUpdateError);
        return new Response(
          JSON.stringify({ error: orderUpdateError.message }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
        );
      }

      console.log(`Order completed for session ${sessionId}`);

      // Enroll children in classes based on class_student_map
      if (classStudentMapRaw) {
        const classStudentMap = JSON.parse(classStudentMapRaw);
        console.log("Class-student mappings:", classStudentMap);

        for (const classId in classStudentMap) {
          const studentId = classStudentMap[classId];
          console.log(`Enrolling student ${studentId} in class ${classId}`);

          // Check if enrollment already exists
          const { data: existingEnrollment } = await supabaseAdmin
            .from("enrollments")
            .select("id")
            .eq("student_id", studentId)
            .eq("class_id", classId)
            .single();

          if (!existingEnrollment) {
            const { error: enrollmentError } = await supabaseAdmin
              .from("enrollments")
              .insert({
                student_id: studentId,
                class_id: classId,
                gym_id: gymId,
                start_date: new Date().toISOString().split('T')[0], // Today's date
              });

            if (enrollmentError) {
              console.error(`Error enrolling student ${studentId} in class ${classId}:`, enrollmentError);
              return new Response(
                JSON.stringify({ error: enrollmentError.message }),
                { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
              );
            }

            console.log(`Enrolled student ${studentId} in class ${classId}`);
          } else {
            console.log(`Student ${studentId} already enrolled in class ${classId}`);
          }
        }
      }

      return new Response(JSON.stringify({ 
        success: true, 
        message: "Payment verified and enrollments created" 
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    } else {
      return new Response(JSON.stringify({ 
        success: false, 
        message: "Payment not completed" 
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 400,
      });
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("Payment verification error:", errorMessage);
    
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
