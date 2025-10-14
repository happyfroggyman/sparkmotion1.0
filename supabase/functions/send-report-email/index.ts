import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "npm:resend@4.0.0";
import { renderAsync } from "npm:@react-email/components@0.0.22";
import React from "npm:react@18.3.1";
import { ReportEmail } from "./_templates/report-email.tsx";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const resend = new Resend(Deno.env.get("RESEND_API_KEY"));
    
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const { reportId, reportName, reportData, recipients, gymName } = await req.json();

    console.log(`Sending report email: ${reportName} to ${recipients.length} recipients`);

    if (!reportData || !reportData.data || !reportData.columns) {
      throw new Error("Invalid report data structure");
    }

    if (!recipients || recipients.length === 0) {
      throw new Error("No recipients specified");
    }

    // Prepare summary data
    const summary = {
      totalRecords: reportData.data.length,
      dateRange: reportData.metadata?.dateRange,
    };

    // Render the email template
    const html = await renderAsync(
      React.createElement(ReportEmail, {
        reportName: reportName || "Custom Report",
        reportType: reportData.metadata?.reportType || "custom",
        generatedAt: new Date().toISOString(),
        gymName: gymName || "Your Gym",
        reportData: {
          columns: reportData.columns,
          data: reportData.data,
        },
        summary,
      })
    );

    // Send emails to all recipients
    const emailPromises = recipients.map(async (email: string) => {
      try {
        const { data, error } = await resend.emails.send({
          from: "Reports <reports@resend.dev>", // Update with your verified domain
          to: [email],
          subject: `${reportName} - ${new Date().toLocaleDateString()}`,
          html,
        });

        if (error) {
          console.error(`Failed to send email to ${email}:`, error);
          return { email, success: false, error: error.message };
        }

        console.log(`Email sent successfully to ${email}`);
        return { email, success: true, messageId: data?.id };
      } catch (error) {
        console.error(`Exception sending email to ${email}:`, error);
        return { email, success: false, error: error.message };
      }
    });

    const results = await Promise.all(emailPromises);
    const successCount = results.filter(r => r.success).length;
    const failureCount = results.length - successCount;

    // Log the email sending event
    if (reportId) {
      await supabaseClient
        .from("custom_reports")
        .update({ 
          last_run_at: new Date().toISOString(),
        })
        .eq("id", reportId);
    }

    console.log(`Email sending complete. Success: ${successCount}, Failed: ${failureCount}`);

    return new Response(
      JSON.stringify({
        success: true,
        sent: successCount,
        failed: failureCount,
        results,
        message: `Report sent to ${successCount} of ${recipients.length} recipients`,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error in send-report-email:", error);
    return new Response(
      JSON.stringify({ 
        success: false,
        error: error.message || "Failed to send report email",
        details: error.toString(),
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
