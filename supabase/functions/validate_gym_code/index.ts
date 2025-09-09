import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { code } = await req.json();
    console.log('Validating gym code:', code);

    if (!code) {
      console.error('Missing gym code in request');
      return new Response(
        JSON.stringify({ error: 'Missing gym code' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Query gyms table with case-insensitive matching
    const { data: gymData, error: gymError } = await supabase
      .from('gyms')
      .select('id, name, signup_code')
      .eq('signup_code', code.toUpperCase()) // Ensure case-insensitive matching
      .single();

    console.log('Gym query result:', { gymData, gymError });

    if (gymError || !gymData) {
      console.error('Gym code validation failed:', gymError?.message || 'No gym found');
      return new Response(
        JSON.stringify({ 
          success: false,
          error: 'Invalid gym code. Please check your code and try again.' 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Gym code validation successful:', { gym_id: gymData.id, gym_name: gymData.name });
    return new Response(
      JSON.stringify({
        success: true,
        gym_id: gymData.id,
        gym_name: gymData.name
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in validate_gym_code function:', error);
    return new Response(
      JSON.stringify({ 
        success: false,
        error: 'Internal server error during gym code validation' 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});