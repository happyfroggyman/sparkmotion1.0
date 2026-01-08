import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "npm:resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface NotificationRequest {
  userId: string;
  notificationType: "email_notifications" | "sms_notifications" | "marketing_emails" | "new_features" | "class_reminders" | "billing_alerts";
  subject: string;
  message: string;
  htmlContent?: string;
}

interface NotificationPreferences {
  email_notifications?: boolean;
  sms_notifications?: boolean;
  marketing_emails?: boolean;
  new_features?: boolean;
  class_reminders?: boolean;
  billing_alerts?: boolean;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const { userId, notificationType, subject, message, htmlContent }: NotificationRequest = await req.json();

    console.log(`Processing notification for user ${userId}, type: ${notificationType}`);

    // Validate required fields
    if (!userId || !notificationType || !subject || !message) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: "Missing required fields: userId, notificationType, subject, message" 
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Fetch user's notification preferences and email
    const { data: userData, error: userError } = await supabaseClient
      .from("users")
      .select("email, notification_preferences")
      .eq("id", userId)
      .single();

    if (userError || !userData) {
      console.error("Error fetching user:", userError);
      return new Response(
        JSON.stringify({ success: false, error: "User not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const preferences: NotificationPreferences = userData.notification_preferences || {};
    
    // Check if the user has this notification type enabled
    // Default to true for email_notifications if not set, false for others
    const isEnabled = preferences[notificationType] ?? 
      (notificationType === "email_notifications" ? true : false);

    if (!isEnabled) {
      console.log(`Notification type ${notificationType} is disabled for user ${userId}`);
      return new Response(
        JSON.stringify({ 
          success: true, 
          sent: false, 
          reason: `User has disabled ${notificationType}` 
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check if RESEND_API_KEY is configured
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    if (!resendApiKey) {
      console.warn("RESEND_API_KEY not configured - email will not be sent");
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: "Email service not configured. Please add RESEND_API_KEY to send emails." 
        }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Send email via Resend
    const resend = new Resend(resendApiKey);
    
    const emailHtml = htmlContent || `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">${subject}</h2>
        <p style="color: #555; line-height: 1.6;">${message}</p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
        <p style="color: #999; font-size: 12px;">
          You're receiving this email because you have ${notificationType.replace(/_/g, ' ')} enabled.
          <br>You can manage your notification preferences in your account settings.
        </p>
      </div>
    `;

    const { data: emailData, error: emailError } = await resend.emails.send({
      from: "SparkMotion <notifications@resend.dev>",
      to: [userData.email],
      subject: subject,
      html: emailHtml,
    });

    if (emailError) {
      console.error("Error sending email:", emailError);
      return new Response(
        JSON.stringify({ success: false, error: emailError.message }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Email sent successfully to ${userData.email}, messageId: ${emailData?.id}`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        sent: true, 
        messageId: emailData?.id,
        recipient: userData.email 
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Error in send-notification function:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
