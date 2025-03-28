
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4";

// Set up CORS headers for browser requests
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Generate a random 8-character alphanumeric code for gyms
const generateGymCode = () => {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += characters.charAt(Math.floor(Math.random() * characters.length));
  }
  return code;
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

    const { user_id, email, first_name, last_name, gym_name } = requestData;

    if (!user_id) {
      console.error("Missing required user_id");
      throw new Error("Missing required user ID");
    }

    console.log(`Processing admin signup for user: ${user_id}`);

    // Get Supabase URL and service role key from environment variables
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseServiceKey) {
      console.error("Missing Supabase environment variables");
      throw new Error("Missing Supabase environment variables");
    }

    // Initialize Supabase client with service role key (admin privileges)
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Add a delay to ensure any database operations from auth signup are complete
    console.log("Adding delay to ensure auth signup operations are complete...");
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Check if the user exists in auth.users
    console.log("Fetching user from auth.users...");
    const { data: authUser, error: authUserError } = await supabase.auth.admin.getUserById(user_id);
    
    if (authUserError) {
      console.error("Error fetching user from auth:", authUserError);
      throw new Error(`User not found in auth system: ${authUserError.message}`);
    }
    
    if (!authUser || !authUser.user) {
      console.error("User not found in auth system");
      throw new Error("User not found in auth system");
    }
    
    console.log(`Verified user exists in auth: ${user_id}`);

    // Now check if the user exists in the public.users table
    console.log("Checking if user exists in public.users...");
    const { data: publicUser, error: publicUserError } = await supabase
      .from("users")
      .select("*")
      .eq("id", user_id)
      .single();
      
    if (publicUserError && publicUserError.code !== "PGRST116") { // PGRST116 is "No rows returned"
      console.error("Error checking for user in public.users:", publicUserError);
      throw new Error(`Failed to check user in public.users: ${publicUserError.message}`);
    }
    
    // If user doesn't exist in public.users table, create them
    if (!publicUser) {
      console.log(`User ${user_id} not found in public.users table, creating...`);
      
      const { error: createUserError } = await supabase
        .from("users")
        .insert({
          id: user_id,
          email: email,
          role: "admin",
          first_name: first_name || "",
          last_name: last_name || ""
        });
        
      if (createUserError) {
        console.error("Error creating user in public.users table:", createUserError);
        throw new Error(`Failed to create user in database: ${createUserError.message}`);
      }
      
      console.log(`User ${user_id} created in public.users table`);
    } else {
      console.log(`User ${user_id} already exists in public.users table`);
    }

    // Generate a unique gym code
    let gymCode = '';
    let isUnique = false;
    let attempts = 0;
    const MAX_ATTEMPTS = 10;

    while (!isUnique && attempts < MAX_ATTEMPTS) {
      attempts++;
      gymCode = generateGymCode();
      console.log(`Attempt ${attempts}: Generated gym code: ${gymCode}`);
      
      const { data: existingGym, error: codeCheckError } = await supabase
        .from("gyms")
        .select("id")
        .eq("code", gymCode)
        .single();
      
      if (codeCheckError && codeCheckError.code === "PGRST116") {
        // PGRST116 means "No rows returned" which is what we want (code is unique)
        isUnique = true;
        console.log(`Confirmed gym code ${gymCode} is unique`);
      } else if (codeCheckError) {
        console.error(`Error checking if gym code ${gymCode} exists:`, codeCheckError);
      } else {
        console.log(`Gym code ${gymCode} already exists, trying another one`);
      }
    }

    if (!isUnique) {
      throw new Error("Failed to generate a unique gym code after multiple attempts");
    }

    // Create a new gym with the provided name and generated code
    const gymNameToUse = gym_name || `New Gym`;
    
    console.log(`Creating gym: ${gymNameToUse} with code: ${gymCode}`);
    
    const { data: gym, error: gymError } = await supabase
      .from("gyms")
      .insert({ 
        name: gymNameToUse,
        code: gymCode
      })
      .select()
      .single();

    if (gymError) {
      console.error("Error creating gym:", gymError);
      throw gymError;
    }

    console.log(`Gym created with ID: ${gym.id} and code: ${gymCode}`);

    // Update the user record with the new gym_id and set role to admin
    console.log("Updating user with gym_id and role...");
    const { error: userError } = await supabase
      .from("users")
      .update({ 
        gym_id: gym.id,
        role: "admin" 
      })
      .eq("id", user_id);

    if (userError) {
      console.error("Error updating user:", userError);
      throw userError;
    }

    console.log(`User ${user_id} updated with gym_id ${gym.id} and role admin`);

    // Return success response
    return new Response(
      JSON.stringify({ 
        success: true, 
        message: "Gym created and user updated successfully",
        gym_id: gym.id,
        gym_code: gymCode
      }),
      { 
        headers: { 
          ...corsHeaders,
          "Content-Type": "application/json" 
        } 
      }
    );
  } catch (error) {
    console.error("Error in create_gym_on_admin_signup function:", error);
    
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
