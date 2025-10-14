import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    console.log("Checking for scheduled reports to process...");

    const now = new Date();
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    const currentDay = now.getDay(); // 0-6 (Sunday-Saturday)
    const currentDate = now.getDate(); // 1-31
    const currentTime = `${currentHour.toString().padStart(2, "0")}:${currentMinute.toString().padStart(2, "0")}`;

    // Fetch all active scheduled reports
    const { data: reports, error: reportsError } = await supabaseClient
      .from("custom_reports")
      .select("*")
      .not("schedule", "is", null);

    if (reportsError) {
      console.error("Error fetching reports:", reportsError);
      throw reportsError;
    }

    console.log(`Found ${reports?.length || 0} scheduled reports`);

    const processedReports = [];

    for (const report of reports || []) {
      const schedule = report.schedule as any;
      
      if (!schedule || !schedule.is_active) {
        continue;
      }

      // Check if it's time to run this report
      let shouldRun = false;
      const [scheduleHour, scheduleMinute] = schedule.time_of_day.split(":").map(Number);

      // Check if current time matches schedule time (within 5 minute window)
      const timeMatches = 
        currentHour === scheduleHour && 
        Math.abs(currentMinute - scheduleMinute) < 5;

      if (!timeMatches) {
        continue;
      }

      switch (schedule.frequency) {
        case "daily":
          shouldRun = true;
          break;
        case "weekly":
          shouldRun = schedule.day_of_week === currentDay;
          break;
        case "monthly":
          shouldRun = schedule.day_of_month === currentDate;
          break;
        case "quarterly":
          // Run on the first day of each quarter (Jan 1, Apr 1, Jul 1, Oct 1)
          const month = now.getMonth();
          shouldRun = currentDate === 1 && [0, 3, 6, 9].includes(month);
          break;
      }

      if (shouldRun) {
        console.log(`Processing report: ${report.name} (${report.id})`);
        
        try {
          // Execute the report
          const executeResponse = await supabaseClient.functions.invoke(
            "execute-custom-report",
            {
              body: { reportId: report.id },
            }
          );

          if (executeResponse.error) {
            throw executeResponse.error;
          }

          // Send email with results
          const emailResponse = await supabaseClient.functions.invoke(
            "send-report-email",
            {
              body: {
                reportId: report.id,
                reportName: report.name,
                reportData: executeResponse.data,
                recipients: schedule.email_recipients,
                gymName: report.gym_name || "Your Gym",
              },
            }
          );

          if (emailResponse.error) {
            throw emailResponse.error;
          }

          processedReports.push({
            id: report.id,
            name: report.name,
            status: "success",
          });

          console.log(`Successfully processed report: ${report.name}`);
        } catch (error) {
          console.error(`Error processing report ${report.name}:`, error);
          processedReports.push({
            id: report.id,
            name: report.name,
            status: "error",
            error: error.message,
          });
        }
      }
    }

    return new Response(
      JSON.stringify({
        processed: processedReports.length,
        reports: processedReports,
        timestamp: now.toISOString(),
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error in process-scheduled-reports:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
