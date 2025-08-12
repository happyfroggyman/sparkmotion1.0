
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import "https://deno.land/x/xhr@0.1.0/mod.ts";

// Get API key from environment variable
const DEEPSEEK_API_KEY = Deno.env.get("DEEPSEEK_API_KEY");

// CORS headers
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

serve(async (req) => {
  try {
    // Handle CORS preflight requests
    if (req.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    // Validate API key
    if (!DEEPSEEK_API_KEY) {
      console.error("Missing DEEPSEEK_API_KEY in environment variables");
      return new Response(
        JSON.stringify({ error: "Server configuration error: Missing API key" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Parse request body
    const { userInput, userRole, gymId, prompt } = await req.json();
    
    // Validate required parameters
    if (!userInput) {
      return new Response(
        JSON.stringify({ error: "Missing required parameter: userInput" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Use the provided prompt if available, or build a default one
    const effectivePrompt = prompt || `
      You are Sparky, a virtual assistant for a gym management application called SparkMotion.
      Your role is to assist users (gym admins or clients) with their queries and commands.
      
      **User Role**: ${userRole}
      **Gym ID**: ${gymId}
      **User Input**: "${userInput}"
      
      Provide a helpful, conversational response.
    `;

    // Call the DeepSeek API
    const response = await fetch("https://api.deepseek.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${DEEPSEEK_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: [{ role: "user", content: effectivePrompt }],
        max_tokens: 1000, // Increased from 500 to prevent truncation
        temperature: 0.7,
      }),
    });

    // Handle API errors
    if (!response.ok) {
      const errorText = await response.text();
      console.error("DeepSeek API error:", {
        status: response.status,
        statusText: response.statusText,
        body: errorText,
      });
      
      try {
        // Try to parse error as JSON
        const errorJson = JSON.parse(errorText);
        return new Response(
          JSON.stringify({ error: `DeepSeek API error: ${errorJson.error?.message || response.statusText}` }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      } catch {
        // If can't parse as JSON, return text
        return new Response(
          JSON.stringify({ error: `DeepSeek API error: ${response.statusText}` }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    const data = await response.json();
    const responseText = data.choices[0].message.content;
    
    // Check if response appears truncated (ends mid-sentence or incomplete)
    const isTruncated = responseText && (
      responseText.endsWith('...') ||
      responseText.length >= 1800 && !responseText.endsWith('.') ||
      responseText.includes('Here\'s how to') && !responseText.includes('1.')
    );
    
    if (isTruncated) {
      console.warn("Response appears truncated:", responseText.length, "characters");
    }
    
    // Try to parse the response for structure (intent, entities, etc.)
    try {
      // Parse the structured response
      const lines = responseText.split('\n').map(line => line.trim());
      let intent = 'general_query';
      let entities = {};
      let action = 'none';
      let response = responseText;

      // Extract structured parts if they exist
      const intentLine = lines.find(line => line.startsWith('- Intent:'));
      if (intentLine) {
        intent = intentLine.replace('- Intent:', '').trim();
        
        // Look for entities
        const entitiesLine = lines.find(line => line.startsWith('- Entities:'));
        if (entitiesLine) {
          try {
            const entitiesText = entitiesLine.replace('- Entities:', '').trim();
            entities = JSON.parse(entitiesText || '{}');
          } catch (e) {
            console.warn("Failed to parse entities:", e);
          }
        }
        
        // Get action
        const actionLine = lines.find(line => line.startsWith('- Action:'));
        if (actionLine) {
          action = actionLine.replace('- Action:', '').trim();
        }
        
        // Get response text
        const responseLine = lines.find(line => line.startsWith('- Response:'));
        if (responseLine) {
          response = responseLine.replace('- Response:', '').trim();
        }
      }
      
      return new Response(
        JSON.stringify({
          response: isTruncated ? 
            `${responseText}\n\n⚠️ This response may be incomplete. Please ask me to continue or rephrase your question for a complete answer.` : 
            responseText,
          intent,
          entities,
          action,
          rawResponse: responseText,
          truncated: isTruncated
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    } catch (error) {
      // If structured parsing fails, return the raw response
      console.warn("Failed to parse structured response:", error);
      
      return new Response(
        JSON.stringify({
          response: isTruncated ? 
            `${responseText}\n\n⚠️ This response may be incomplete. Please ask me to continue or rephrase your question for a complete answer.` : 
            responseText,
          intent: "general_query",
          entities: {},
          action: "none",
          rawResponse: responseText,
          truncated: isTruncated
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
  } catch (error) {
    console.error("Unhandled error in edge function:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Unknown error occurred" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
