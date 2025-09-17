
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type UserRole = 'admin' | 'staff' | 'parent';

interface CreateUserRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  gym_id: string;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders, status: 204 });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") as string;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") as string;
    
    // Initialize Supabase client with service role key
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    // Parse request body
    const { email, password, first_name, last_name, role, gym_id } = await req.json() as CreateUserRequest;
    
    if (!email || !password || !first_name || !last_name || !role || !gym_id) {
      return new Response(
        JSON.stringify({ 
          error: "Missing required fields. Please provide email, password, first_name, last_name, role, and gym_id." 
        }),
        { 
          headers: { ...corsHeaders, "Content-Type": "application/json" }, 
          status: 400 
        }
      );
    }
    
    // Validate role
    if (!["admin", "staff", "parent"].includes(role)) {
      return new Response(
        JSON.stringify({ error: "Invalid role. Role must be 'admin', 'staff', or 'parent'." }),
        { 
          headers: { ...corsHeaders, "Content-Type": "application/json" }, 
          status: 400 
        }
      );
    }
    
    // Validate gym_id exists
    const { data: gymData, error: gymError } = await supabase
      .from("gyms")
      .select("id")
      .eq("id", gym_id)
      .single();
      
    if (gymError || !gymData) {
      return new Response(
        JSON.stringify({ error: "Invalid gym_id. The specified gym does not exist." }),
        { 
          headers: { ...corsHeaders, "Content-Type": "application/json" }, 
          status: 400 
        }
      );
    }
    
    // Create user with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Auto-confirm the email
      user_metadata: { 
        role,
        gym_id,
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

    const userId = authData.user.id;
    console.log(`Auth user created successfully: ${userId}`);

    // Explicitly insert into public.users table (don't rely on trigger)
    const { data: userRecord, error: userInsertError } = await supabase
      .from("users")
      .insert({
        id: userId,
        email: email,
        role: role as any, // Cast to satisfy type requirements
        gym_id: gym_id,
        first_name: first_name,
        last_name: last_name
      })
      .select()
      .single();

    if (userInsertError) {
      console.error("Error inserting into users table:", userInsertError);
      
      // Rollback: Delete the auth user since we failed to create the users record
      try {
        await supabase.auth.admin.deleteUser(userId);
        console.log(`Rollback: Deleted auth user ${userId} due to users table insert failure`);
      } catch (rollbackError) {
        console.error("Failed to rollback auth user creation:", rollbackError);
      }

      return new Response(
        JSON.stringify({ 
          error: `Failed to create user record: ${userInsertError.message}` 
        }),
        { 
          headers: { ...corsHeaders, "Content-Type": "application/json" }, 
          status: 500 
        }
      );
    }

    console.log(`User created successfully: ${userId} with role ${role} for gym ${gym_id}`);
    
    return new Response(
      JSON.stringify({ 
        message: "User created successfully",
        userId: authData.user.id,
        role
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 201
      }
    );
    
  } catch (error) {
    console.error("Error in create_user function:", error.message);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { 
        headers: { ...corsHeaders, "Content-Type": "application/json" }, 
        status: 500 
      }
    );
  }
});
