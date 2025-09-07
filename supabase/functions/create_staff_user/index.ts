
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
  gym_id?: string;
  gym_code?: string;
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
    console.log("Request body:", { ...body, password: '[REDACTED]' });
    
    const { email, password, first_name, last_name, gym_id, gym_code } = body as CreateStaffRequest;
    
    if (!email || !password || !first_name || !last_name || (!gym_id && !gym_code)) {
      return new Response(
        JSON.stringify({ 
          error: "Missing required fields. Please provide email, password, first_name, last_name, and either gym_id or gym_code." 
        }),
        { 
          headers: { ...corsHeaders, "Content-Type": "application/json" }, 
          status: 400 
        }
      );
    }
    
    let gymData = null;
    
    // If gym_id is provided, look up by ID, otherwise look up by gym_code
    if (gym_id) {
      console.log(`Looking up gym with id: ${gym_id}`);
      const { data, error: gymError } = await supabase
        .from("gyms")
        .select("id, name")
        .eq("id", gym_id)
        .single();
        
      if (gymError || !data) {
        console.error("Error finding gym with provided id:", gymError || "No gym found");
        return new Response(
          JSON.stringify({ error: "Invalid gym id. The specified gym does not exist." }),
          { 
            headers: { ...corsHeaders, "Content-Type": "application/json" }, 
            status: 400 
          }
        );
      }
      gymData = data;
    } else if (gym_code) {
      console.log(`Looking up gym with signup code: ${gym_code}`);
      const { data, error: gymError } = await supabase
        .from("gyms")
        .select("id, name")
        .eq("signup_code", gym_code)
        .single();
        
      if (gymError || !data) {
        console.error("Error finding gym with provided code:", gymError || "No gym found");
        return new Response(
          JSON.stringify({ error: "Invalid gym code. Please check the code and try again." }),
          { 
            headers: { ...corsHeaders, "Content-Type": "application/json" }, 
            status: 400 
          }
        );
      }
      gymData = data;
    }
    
    console.log(`Found gym: ${gymData.name} (${gymData.id})`);
    
    // Create user with Supabase Auth
    console.log("Creating auth user...");
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Auto-confirm the email
      user_metadata: { 
        role: "staff",
        gym_id: gymData.id,
        gym_name: gymData.name,
        first_name,
        last_name
      }
    });
    
    if (authError) {
      console.error("Error creating user:", authError);
      
      // Check if user already exists
      if (authError.message?.includes('already registered')) {
        return new Response(
          JSON.stringify({ error: "A user with this email address already exists." }),
          { 
            headers: { ...corsHeaders, "Content-Type": "application/json" }, 
            status: 409 
          }
        );
      }
      
      return new Response(
        JSON.stringify({ error: authError.message }),
        { 
          headers: { ...corsHeaders, "Content-Type": "application/json" }, 
          status: 400 
        }
      );
    }
    
    console.log(`Auth user created successfully: ${authData.user.id}`);
    
    // Explicitly insert user into the public.users table
    console.log(`Inserting user ${authData.user.id} into public.users table...`);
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
      
      // Check if this is a duplicate key error (user might have been created by trigger)
      if (insertError.code === '23505' || insertError.message?.includes('duplicate key')) {
        console.log("User may have been created by trigger, checking...");
      } else {
        // For other errors, try to check if user was created by trigger
        console.log("Insert failed, checking if user was created by trigger...");
      }
      
      // Wait a moment for potential triggers to complete
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Check if the user record exists
      const { data: existingUser, error: checkError } = await supabase
        .from("users")
        .select("*")
        .eq("id", authData.user.id)
        .single();
        
      if (checkError || !existingUser) {
        console.error("User not found in public.users table after auth creation:", checkError || "No user found");
        return new Response(
          JSON.stringify({ 
            error: "Failed to create user in database. Please try again or contact support.",
            details: insertError.message
          }),
          { 
            headers: { ...corsHeaders, "Content-Type": "application/json" }, 
            status: 500 
          }
        );
      } else {
        console.log("User was created by trigger:", existingUser);
        
        // Update the user with correct gym_id and role if needed
        if (!existingUser.gym_id || existingUser.role !== "staff") {
          console.log("Updating user with correct gym_id and role...");
          const { error: updateError } = await supabase
            .from("users")
            .update({ 
              gym_id: gymData.id, 
              role: "staff",
              first_name: first_name,
              last_name: last_name
            })
            .eq("id", authData.user.id);
            
          if (updateError) {
            console.error("Error updating user with gym_id and role:", updateError);
            // Continue despite update error
            console.log("Continuing despite update error - user account was created");
          } else {
            console.log("Successfully updated user with gym information");
          }
        }
      }
    } else {
      console.log("Successfully inserted user into public.users table");
    }
    
    console.log(`Staff user created successfully: ${authData.user.id} for gym ${gymData.id} (${gymData.name})`);
    
    return new Response(
      JSON.stringify({ 
        message: "Staff user created successfully",
        userId: authData.user.id,
        gymId: gymData.id,
        gymName: gymData.name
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
