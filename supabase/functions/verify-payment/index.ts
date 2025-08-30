
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log("Starting payment verification");
    
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");

    if (!stripeKey) {
      console.error("Missing STRIPE_SECRET_KEY");
      return new Response(
        JSON.stringify({ error: "Missing Stripe configuration" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
      );
    }

    const stripe = new Stripe(stripeKey, {
      apiVersion: "2023-10-16",
    });

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    let event;

    if (webhookSecret) {
      // Webhook signature verification
      const signature = req.headers.get("stripe-signature");
      const body = await req.text();

      if (!signature) {
        console.error("Missing stripe-signature header");
        return new Response(
          JSON.stringify({ error: "Missing stripe-signature header" }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
        );
      }

      try {
        event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
        console.log("Webhook signature verified successfully");
      } catch (err) {
        console.error("Webhook signature verification failed:", err.message);
        return new Response(
          JSON.stringify({ error: `Webhook signature verification failed: ${err.message}` }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
        );
      }
    } else {
      // For testing without webhook signature
      const body = await req.json();
      event = body;
    }

    console.log("Event type:", event.type);

    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      console.log("Processing checkout session:", session.id);
      console.log("Session metadata:", session.metadata);

      const userId = session.metadata?.user_id;
      const gymId = session.metadata?.gym_id;
      const classStudentMapRaw = session.metadata?.class_student_map;

      if (!userId || !gymId) {
        console.error("Missing required metadata:", { userId, gymId });
        return new Response(
          JSON.stringify({ error: "Missing required metadata" }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
        );
      }

      // Update order status
      const { error: updateError } = await supabase
        .from("orders")
        .update({ status: "completed" })
        .eq("stripe_session_id", session.id);

      if (updateError) {
        console.error("Error updating order:", updateError);
        return new Response(
          JSON.stringify({ error: updateError.message }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
        );
      }

      console.log("Order status updated to completed");

      // First, try to get enrollments from pending_enrollments table
      console.log("Fetching pending enrollments for sessionId:", session.id);
      const { data: pendingEnrollments, error: fetchError } = await supabase
        .from("pending_enrollments")
        .select("class_id, student_id, gym_id")
        .eq("session_id", session.id);

      if (fetchError) {
        console.error("Error fetching pending enrollments:", fetchError);
        return new Response(
          JSON.stringify({ error: "Failed to fetch pending enrollments: " + fetchError.message }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
        );
      }

      console.log("Pending enrollments fetched:", pendingEnrollments);

      if (pendingEnrollments && pendingEnrollments.length > 0) {
        // Log current enrollments table state
        const { data: currentEnrollments, error: currentEnrollmentsError } = await supabase
          .from("enrollments")
          .select("*")
          .eq("gym_id", gymId);

        if (currentEnrollmentsError) {
          console.error("Error fetching current enrollments:", currentEnrollmentsError);
        } else {
          console.log("Current enrollments before insert:", currentEnrollments);
        }

        // Process enrollments from pending_enrollments table
        for (const enrollment of pendingEnrollments) {
          const { class_id, student_id, gym_id } = enrollment;
          console.log(`Enrolling student ${student_id} in class ${class_id}`);

          // Validate data before insert
          const { data: studentData, error: studentError } = await supabase
            .from("students")
            .select("id")
            .eq("id", student_id)
            .single();

          if (studentError || !studentData) {
            console.error(`Student ${student_id} does not exist:`, studentError?.message || "Not found");
            continue;
          }

          const { data: classData, error: classError } = await supabase
            .from("classes")
            .select("id")
            .eq("id", class_id)
            .single();

          if (classError || !classData) {
            console.error(`Class ${class_id} does not exist:`, classError?.message || "Not found");
            continue;
          }

          const { error: enrollmentError } = await supabase
            .from("enrollments")
            .insert({
              student_id,
              class_id,
              gym_id,
              start_date: new Date().toISOString().split('T')[0], // Today's date
              active: true
            });

          if (enrollmentError) {
            console.error(`Error enrolling student ${student_id} in class ${class_id}:`, enrollmentError);
            return new Response(
              JSON.stringify({ error: enrollmentError.message }),
              { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
            );
          }

          console.log(`Successfully enrolled student ${student_id} in class ${class_id}`);
        }

        // Log enrollments table state after insert
        const { data: updatedEnrollments, error: updatedEnrollmentsError } = await supabase
          .from("enrollments")
          .select("*")
          .eq("gym_id", gymId);

        if (updatedEnrollmentsError) {
          console.error("Error fetching updated enrollments:", updatedEnrollmentsError);
        } else {
          console.log("Enrollments after insert:", updatedEnrollments);
        }

        // Clean up pending enrollments after successful processing
        const { error: deleteError } = await supabase
          .from("pending_enrollments")
          .delete()
          .eq("session_id", session.id);

        if (deleteError) {
          console.error("Error deleting pending enrollments:", deleteError);
          // Log the error but don't fail the webhook, as enrollment is complete
        } else {
          console.log("Deleted pending enrollments for session:", session.id);
        }
      } else {
        console.log("No pending enrollments found, trying metadata fallback");

        // Fallback to metadata-based enrollments
        if (classStudentMapRaw) {
          try {
            const classStudentMap = JSON.parse(classStudentMapRaw);
            console.log("Parsed class-student mappings from metadata:", classStudentMap);

            for (const [classId, studentId] of Object.entries(classStudentMap)) {
              console.log(`Enrolling student ${studentId} in class ${classId} (via metadata)`);

              const { error: enrollmentError } = await supabase
                .from("enrollments")
                .insert({
                  student_id: studentId,
                  class_id: classId,
                  gym_id: gymId,
                  start_date: new Date().toISOString().split('T')[0], // Today's date
                  active: true
                });

              if (enrollmentError) {
                console.error(`Error enrolling student ${studentId} in class ${classId}:`, enrollmentError);
                return new Response(
                  JSON.stringify({ error: enrollmentError.message }),
                  { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
                );
              }

              console.log(`Successfully enrolled student ${studentId} in class ${classId} (via metadata)`);
            }
          } catch (parseError) {
            console.error("Error parsing class_student_map:", parseError);
            return new Response(
              JSON.stringify({ error: "Invalid class_student_map format" }),
              { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
            );
          }
        } else {
          console.log("No class_student_map found in metadata - no enrollments to process");
        }
      }
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });

  } catch (error) {
    console.error("Payment verification error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
