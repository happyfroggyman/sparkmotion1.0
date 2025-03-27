
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4";

// Set up CORS headers for browser requests
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get request body and log it for debugging
    const requestData = await req.json();
    console.log("Received request data:", JSON.stringify(requestData));

    const { email } = requestData;

    if (!email) {
      console.error("Missing required email");
      throw new Error("Missing required email");
    }

    console.log(`Checking if user exists in auth.users with email: ${email}`);

    // Get Supabase URL and service role key from environment variables
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseServiceKey) {
      console.error("Missing Supabase environment variables");
      throw new Error("Missing Supabase environment variables");
    }

    // Initialize Supabase client with service role key (admin privileges)
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Fetch all users (Supabase doesn't provide a direct getUserByEmail, so we fetch and filter)
    const { data: users, error: fetchError } = await supabase.auth.admin.listUsers();

    if (fetchError) {
      console.error("Error fetching users from auth:", fetchError);
      throw new Error(`Failed to fetch users: ${fetchError.message}`);
    }

    // Check if a user with the given email exists
    const userExists = users.users.some(user => user.email === email);
    console.log(`User with email ${email} exists in auth.users: ${userExists}`);

    // Return success response
    return new Response(
      JSON.stringify({
        success: true,
        exists: userExists
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json"
        }
      }
    );
  } catch (error) {
    console.error("Error in check_user_in_auth function:", error);

    return new Response(
      JSON.stringify({
        success: false,
        error: error.message
      }),
      {
        status: 400,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json"
        }
      }
    );
  }
});
