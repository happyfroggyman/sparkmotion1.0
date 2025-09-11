import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Initialize Supabase client with service role key for bypassing RLS
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get the authenticated user from the request
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'No authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create client with anon key to get user info
    const anonSupabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    );

    const { data: { user }, error: userError } = await anonSupabase.auth.getUser(authHeader.replace('Bearer ', ''));
    
    if (userError || !user) {
      console.error('Failed to get user:', userError);
      return new Response(
        JSON.stringify({ error: 'Invalid token or user not found' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Ensuring user profile for:', user.id);

    // Extract user metadata
    const metadata = user.user_metadata || {};
    const gymId = metadata.gym_id;
    const role = metadata.role || 'parent';
    const firstName = metadata.first_name || '';
    const lastName = metadata.last_name || '';

    console.log('User metadata:', { gymId, role, firstName, lastName });

    // Validate gym_id and preserve existing gym_id if metadata is invalid
    // 1) Fetch existing user (if any)
    const { data: existingUser } = await supabase
      .from('users')
      .select('id, gym_id')
      .eq('id', user.id)
      .maybeSingle();

    // 2) If metadata has a gym_id, verify it exists
    let gymIdToUse: string | null = null;
    if (gymId) {
      const { data: gymRecord } = await supabase
        .from('gyms')
        .select('id')
        .eq('id', gymId)
        .maybeSingle();
      if (gymRecord?.id) {
        gymIdToUse = gymId;
      } else {
        console.warn('ensure-user-profile: Provided gym_id does not exist, ignoring:', gymId);
      }
    }

    // If invalid or missing, keep existing gym_id if present
    if (!gymIdToUse && existingUser?.gym_id) {
      gymIdToUse = existingUser.gym_id as unknown as string;
    }

    // Build payload without forcing created_at; let DB defaults handle it
    const upsertPayload: any = {
      id: user.id,
      email: user.email,
      role: role,
      first_name: firstName,
      last_name: lastName,
    };
    if (gymIdToUse) {
      upsertPayload.gym_id = gymIdToUse;
    }

    const { data: upsertedUser, error: upsertError } = await supabase
      .from('users')
      .upsert(upsertPayload, { onConflict: 'id' })
      .select()
      .single();

    if (upsertError) {
      console.error('Failed to upsert user profile:', upsertError);
      return new Response(
        JSON.stringify({ error: 'Failed to ensure user profile', details: upsertError.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('User profile ensured:', upsertedUser);

    return new Response(
      JSON.stringify({ 
        success: true, 
        user: upsertedUser,
        message: 'User profile ensured successfully' 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Unexpected error in ensure-user-profile:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});