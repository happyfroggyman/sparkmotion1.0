
import { serve } from 'https://deno.land/std@0.131.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.23.0';

serve(async (req) => {
  // Create a Supabase client with the service role key
  const supabaseClient = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
  
  // Get the authorization header from the request
  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return new Response(
      JSON.stringify({ error: 'No authorization header' }),
      { headers: { 'Content-Type': 'application/json' }, status: 401 }
    );
  }
  
  // Extract the token
  const token = authHeader.replace('Bearer ', '');
  
  // Verify the user with the provided token
  const { data: { user }, error: userError } = await supabaseClient.auth.getUser(token);
  if (userError || !user) {
    return new Response(
      JSON.stringify({ error: 'Invalid token', details: userError }),
      { headers: { 'Content-Type': 'application/json' }, status: 401 }
    );
  }
  
  // Parse the request to get the registration ID
  const { registration_id } = await req.json();
  
  if (!registration_id) {
    return new Response(
      JSON.stringify({ error: 'Missing registration_id parameter' }),
      { headers: { 'Content-Type': 'application/json' }, status: 400 }
    );
  }
  
  try {
    // Use the service role to bypass RLS and delete the registration
    const { error } = await supabaseClient
      .from('event_registrations')
      .delete()
      .eq('id', registration_id);
    
    if (error) {
      console.error('Error deleting registration:', error);
      return new Response(
        JSON.stringify({ error: error.message }),
        { headers: { 'Content-Type': 'application/json' }, status: 400 }
      );
    }
    
    return new Response(
      JSON.stringify({ success: true, message: 'Registration deleted successfully' }),
      { headers: { 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (error) {
    console.error('Unexpected error:', error);
    return new Response(
      JSON.stringify({ error: 'Unexpected error occurred' }),
      { headers: { 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
