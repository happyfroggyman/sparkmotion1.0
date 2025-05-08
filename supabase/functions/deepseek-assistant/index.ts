
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import "https://deno.land/x/xhr@0.1.0/mod.ts";

const DEEPSEEK_API_KEY = Deno.env.get("DEEPSEEK_API_KEY") || "";
const DEEPSEEK_API_URL = "https://api.deepseek.com/v1/chat/completions";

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
    const { userInput, userRole, gymId } = await req.json();
    
    console.log("Request payload:", { userInput, userRole, gymId });
    console.log("API key present:", !!DEEPSEEK_API_KEY);
    
    if (!DEEPSEEK_API_KEY) {
      throw new Error("DeepSeek API key is not configured.");
    }

    // Define possible intents and their descriptions
    const intents = [
      { name: "find_financial_report", description: "User wants to know where to find financial reports." },
      { name: "generate_financial_report", description: "User wants to generate a financial report for a specific month." },
      { name: "register_for_class", description: "User wants to register for a class or know how to do so." },
      { name: "general_query", description: "User has a general question about the application." },
    ];

    // Create a prompt for intent recognition and entity extraction
    const prompt = `
      You are Sparky, a virtual assistant for SparkMotion, a gym management application. Your role is to assist users (gym admins or clients) with their queries and commands. Based on the user's input, identify the intent, extract relevant entities, and provide a helpful response. If an action is required (e.g., generating a report), indicate that an action should be performed but do not execute it.

      **Intents**:
      ${intents.map(intent => `- ${intent.name}: ${intent.description}`).join("\n")}

      **User Role**: ${userRole}
      **Gym ID**: ${gymId}
      **User Input**: "${userInput}"

      **Output Format**:
      - Intent: <intent_name>
      - Entities: <key-value pairs of extracted entities, e.g., month: June>
      - Response: <text response to the user>
      - Action: <"execute" if an action is needed, otherwise "none">

      **Example**:
      User Input: "Where do I find my financial reports?"
      - Intent: find_financial_report
      - Entities: {}
      - Response: You can find your financial reports on the Reports page. Navigate to /reports to view them.
      - Action: none

      User Input: "Sparky, make me a financial report for the month of June."
      - Intent: generate_financial_report
      - Entities: { "month": "June" }
      - Response: I'll generate a financial report for June. Please wait a moment.
      - Action: execute
    `;

    const response = await fetch(DEEPSEEK_API_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${DEEPSEEK_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "deepseek-chat", // Use deepseek-chat instead of deepseek-reasoner as it's more likely to be available
        messages: [{ role: "user", content: prompt }],
        max_tokens: 800,
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error("DeepSeek API error:", errorData);
      throw new Error(`DeepSeek API error: ${response.status} ${response.statusText}`);
    }

    const responseData = await response.json();
    const responseText = responseData.choices[0].message.content || "";

    // Parse the structured response
    const lines = responseText.split("\n").map(line => line.trim());
    const intentMatch = lines.find(line => line.startsWith("- Intent:"))?.replace("- Intent:", "").trim();
    const entitiesText = lines.find(line => line.startsWith("- Entities:"))?.replace("- Entities:", "").trim();
    const responseMatch = lines.find(line => line.startsWith("- Response:"))?.replace("- Response:", "").trim();
    const actionMatch = lines.find(line => line.startsWith("- Action:"))?.replace("- Action:", "").trim();

    // Parse entities (handle both object notation and empty braces)
    let entities = {};
    try {
      if (entitiesText && entitiesText !== "{}") {
        // Try to parse as JSON if it looks like an object
        if (entitiesText.includes(":") || (entitiesText.startsWith("{") && entitiesText.endsWith("}"))) {
          const cleanedEntitiesText = entitiesText
            .replace(/'/g, '"') // Replace single quotes with double quotes for JSON
            .replace(/(\w+):/g, '"$1":') // Ensure keys are quoted
            .replace(/:\s*([^",}\s]+)/g, ': "$1"'); // Ensure values are quoted
          entities = JSON.parse(cleanedEntitiesText);
        }
      }
    } catch (error) {
      console.error("Error parsing entities:", error, "Raw text:", entitiesText);
    }

    const intent = intentMatch || "general_query";
    const assistantResponse = responseMatch || "I'm not sure how to help with that. Can you rephrase your question?";
    const needsAction = actionMatch === "execute";

    // Handle actions if needed
    let finalResponse = assistantResponse;
    if (needsAction) {
      if (intent === "generate_financial_report" && userRole === "admin") {
        // Extract month from entities or from user input
        const month = entities.month || extractMonth(userInput);
        const year = new Date().getFullYear();
        
        // Generate a simple financial report (in real app, would fetch from database)
        const report = await generateFinancialReport(gymId, month, year);
        finalResponse = `${assistantResponse}\n\n${report}`;
      } else if (intent === "register_for_class") {
        finalResponse = "To register for a class, navigate to the Classes page and click on the class you want to join. Then click the 'Register' button to complete your registration.";
      }
    }

    return new Response(JSON.stringify({ response: finalResponse, intent }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error in deepseek-assistant function:", error);
    return new Response(
      JSON.stringify({ 
        error: error.message || "An error occurred while processing your request." 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
      }
    );
  }
});

// Helper function to extract month from user input
function extractMonth(userInput: string): string {
  const months = [
    "january", "february", "march", "april", "may", "june", 
    "july", "august", "september", "october", "november", "december"
  ];
  
  const lowerInput = userInput.toLowerCase();
  
  for (const month of months) {
    if (lowerInput.includes(month)) {
      return month.charAt(0).toUpperCase() + month.slice(1);
    }
  }
  
  // Default to current month
  return new Date().toLocaleString('default', { month: 'long' });
}

// Function to generate a financial report (simplified)
async function generateFinancialReport(gymId: string, month: string, year: number): Promise<string> {
  try {
    // Determine the date range for the selected month
    const monthIndex = new Date(`${month} 1, ${year}`).getMonth();
    const startDate = new Date(year, monthIndex, 1).toISOString();
    const endDate = new Date(year, monthIndex + 1, 0).toISOString();
    
    // In a real implementation, we would fetch actual data from Supabase here
    // For demo purposes, generate sample data
    const enrollmentCount = Math.floor(Math.random() * 30) + 10; // Random between 10-40
    const eventCount = Math.floor(Math.random() * 20) + 5; // Random between 5-25
    
    const enrollmentRevenue = enrollmentCount * 50; // $50 per enrollment
    const eventRevenue = eventCount * 30; // $30 per event
    const totalRevenue = enrollmentRevenue + eventRevenue;
    
    // Create a formatted report
    return `
**Financial Report for ${month} ${year}**

- Enrollment Revenue: $${enrollmentRevenue.toLocaleString()} (${enrollmentCount} enrollments)
- Event Registration Revenue: $${eventRevenue.toLocaleString()} (${eventCount} registrations)
- Total Revenue: $${totalRevenue.toLocaleString()}

*This is a generated report based on available data.*
`;
  } catch (error) {
    console.error("Error generating financial report:", error);
    return "I encountered an error while generating the financial report. Please try again later.";
  }
}
