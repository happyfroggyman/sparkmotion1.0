import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Create Supabase client for auth operations
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("No authorization header provided");
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    
    if (userError) throw new Error(`Authentication error: ${userError.message}`);
    const user = userData.user;
    if (!user?.id) throw new Error("User not authenticated");

    console.log(`Fixing metadata for user: ${user.id}`);

    // Get user's gym_id from users table
    const { data: userRecord, error: queryError } = await supabaseClient
      .from('users')
      .select('gym_id, role, first_name, last_name')
      .eq('id', user.id)
      .single();

    if (queryError) {
      throw new Error(`Failed to fetch user record: ${queryError.message}`);
    }

    if (!userRecord.gym_id) {
      throw new Error('User has no gym_id in users table');
    }

    // Update user metadata to include gym_id and other missing data
    const { error: metadataError } = await supabaseClient.auth.admin.updateUserById(
      user.id,
      {
        user_metadata: {
          ...user.user_metadata,
          gym_id: userRecord.gym_id,
          role: userRecord.role,
          first_name: userRecord.first_name,
          last_name: userRecord.last_name,
        }
      }
    );

    if (metadataError) {
      throw new Error(`Failed to update user metadata: ${metadataError.message}`);
    }

    console.log(`Successfully updated metadata for user ${user.id} with gym_id: ${userRecord.gym_id}`);

    return new Response(JSON.stringify({ 
      success: true, 
      message: "User metadata updated successfully",
      gym_id: userRecord.gym_id
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("Error fixing user metadata:", errorMessage);
    
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});