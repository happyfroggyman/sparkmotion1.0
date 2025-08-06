
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface CreateStaffRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  gym_code: string;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders, status: 204 });
  }

  try {
    console.log("Starting create_staff_user function");
    const supabaseUrl = Deno.env.get("SUPABASE_URL") as string;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") as string;
    
    // Initialize Supabase client with service role key
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    // Parse request body
    const body = await req.json();
    console.log("Request body:", body);
    
    const { email, password, first_name, last_name, gym_code } = body as CreateStaffRequest;
    
    if (!email || !password || !first_name || !last_name || !gym_code) {
      return new Response(
        JSON.stringify({ 
          error: "Missing required fields. Please provide email, password, first_name, last_name, and gym_code." 
        }),
        { 
          headers: { ...corsHeaders, "Content-Type": "application/json" }, 
          status: 400 
        }
      );
    }
    
    // Validate gym_code exists - check signup_code column for staff invitations
    console.log(`Looking up gym with signup code: ${gym_code}`);
    const { data: gymData, error: gymError } = await supabase
      .from("gyms")
      .select("id, name")
      .eq("signup_code", gym_code)
      .single();
      
    if (gymError || !gymData) {
      console.error("Error finding gym with provided code:", gymError || "No gym found");
      return new Response(
        JSON.stringify({ error: "Invalid gym code. The specified gym does not exist." }),
        { 
          headers: { ...corsHeaders, "Content-Type": "application/json" }, 
          status: 400 
        }
      );
    }
    
    console.log(`Found gym: ${gymData.name} (${gymData.id}) for code: ${gym_code}`);
    
    // Create user with Supabase Auth
    console.log("Creating auth user...");
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Auto-confirm the email
      user_metadata: { 
        role: "staff",
        gym_id: gymData.id,
        first_name,
        last_name
      }
    });
    
    if (authError) {
      console.error("Error creating user:", authError);
      return new Response(
        JSON.stringify({ error: authError.message }),
        { 
          headers: { ...corsHeaders, "Content-Type": "application/json" }, 
          status: 400 
        }
      );
    }
    
    // Explicitly insert user into the public.users table
    console.log(`Explicitly inserting user ${authData.user.id} into public.users table...`);
    const { error: insertError } = await supabase
      .from("users")
      .insert({
        id: authData.user.id,
        email: email,
        first_name: first_name,
        last_name: last_name,
        role: "staff",
        gym_id: gymData.id
      });
      
    if (insertError) {
      console.error("Error inserting user into public.users:", insertError);
      
      // If insert fails, log the error but don't fail the process yet
      // We'll still check if the user was created by the trigger
      console.log("Checking if user was created by trigger...");
      
      // Wait a moment for potential triggers to complete
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Check if the user record exists
      const { data: existingUser, error: checkError } = await supabase
        .from("users")
        .select("*")
        .eq("id", authData.user.id)
        .single();
        
      if (checkError || !existingUser) {
        console.error("User not found in public.users table after auth creation:", checkError || "No user found");
        return new Response(
          JSON.stringify({ error: "Failed to create user in database: " + (insertError.message || "Unknown error") }),
          { 
            headers: { ...corsHeaders, "Content-Type": "application/json" }, 
            status: 500 
          }
        );
      } else {
        console.log("User appears to have been created by a trigger:", existingUser);
        
        // Update the user with gym_id and role if they were created by a trigger but missing these fields
        if (!existingUser.gym_id || existingUser.role !== "staff") {
          console.log("Updating user with correct gym_id and role...");
          const { error: updateError } = await supabase
            .from("users")
            .update({ gym_id: gymData.id, role: "staff" })
            .eq("id", authData.user.id);
            
          if (updateError) {
            console.error("Error updating user with gym_id and role:", updateError);
            // Continue despite update error
            console.log("Continuing despite update error - user account was created");
          }
        }
      }
    } else {
      console.log("Successfully inserted user into public.users table");
    }
    
    console.log(`Staff user created successfully: ${authData.user.id} for gym ${gymData.id}`);
    
    return new Response(
      JSON.stringify({ 
        message: "Staff user created successfully",
        userId: authData.user.id,
        gymId: gymData.id
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 201
      }
    );
    
  } catch (error) {
    console.error("Error in create_staff_user function:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Internal server error" }),
      { 
        headers: { ...corsHeaders, "Content-Type": "application/json" }, 
        status: 500 
      }
    );
  }
});
