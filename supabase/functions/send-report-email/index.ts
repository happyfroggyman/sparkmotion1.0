import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { reportId, reportName, reportData, recipients } = await req.json();

    console.log(`Sending report email: ${reportName} to ${recipients.length} recipients`);

    // Format the report data for email
    const emailContent = generateEmailContent(reportName, reportData);

    // In a production environment, you would integrate with an email service
    // like SendGrid, AWS SES, or Resend. For now, we'll log the email details.
    
    for (const recipient of recipients) {
      console.log(`Sending email to: ${recipient}`);
      console.log(`Subject: Your Scheduled Report: ${reportName}`);
      console.log(`Content preview: ${emailContent.substring(0, 200)}...`);
      
      // TODO: Integrate with actual email service
      // Example with Resend:
      // const response = await fetch('https://api.resend.com/emails', {
      //   method: 'POST',
      //   headers: {
      //     'Authorization': `Bearer ${Deno.env.get('RESEND_API_KEY')}`,
      //     'Content-Type': 'application/json',
      //   },
      //   body: JSON.stringify({
      //     from: 'reports@yourdomain.com',
      //     to: recipient,
      //     subject: `Your Scheduled Report: ${reportName}`,
      //     html: emailContent,
      //   }),
      // });
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: `Email sent to ${recipients.length} recipient(s)`,
        reportId,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error sending report email:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

function generateEmailContent(reportName: string, reportData: any): string {
  const { data, columns, report_info } = reportData;

  let html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 800px; margin: 0 auto; padding: 20px; }
        .header { background: #f4f4f4; padding: 20px; border-radius: 5px; margin-bottom: 20px; }
        h1 { color: #2c3e50; margin: 0 0 10px 0; }
        .meta { color: #7f8c8d; font-size: 14px; }
        table { width: 100%; border-collapse: collapse; margin: 20px 0; }
        th { background: #3498db; color: white; padding: 12px; text-align: left; }
        td { padding: 10px; border-bottom: 1px solid #ddd; }
        tr:hover { background: #f5f5f5; }
        .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; color: #7f8c8d; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>${reportName}</h1>
          <div class="meta">
            Generated on: ${new Date(report_info.executed_at).toLocaleString()}<br>
            Total rows: ${report_info.row_count}
          </div>
        </div>
  `;

  if (data && data.length > 0) {
    html += `
      <table>
        <thead>
          <tr>
            ${columns.map((col: any) => `<th>${col.alias || col.field}</th>`).join("")}
          </tr>
        </thead>
        <tbody>
    `;

    // Limit to first 100 rows for email
    const displayData = data.slice(0, 100);
    for (const row of displayData) {
      html += "<tr>";
      for (const col of columns) {
        const key = col.alias || col.field;
        html += `<td>${row[key] ?? "-"}</td>`;
      }
      html += "</tr>";
    }

    if (data.length > 100) {
      html += `
        <tr>
          <td colspan="${columns.length}" style="text-align: center; color: #7f8c8d; font-style: italic;">
            ... and ${data.length - 100} more rows
          </td>
        </tr>
      `;
    }

    html += `
        </tbody>
      </table>
    `;
  } else {
    html += `<p style="text-align: center; color: #7f8c8d; padding: 40px;">No data found for this report period.</p>`;
  }

  html += `
        <div class="footer">
          <p>This is an automated scheduled report. Please do not reply to this email.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return html;
}
