import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { gym_id } = await req.json();
    
    if (!gym_id) {
      return new Response(
        JSON.stringify({ error: 'gym_id is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Fetching gym info for gym_id:', gym_id);

    // Use service role to bypass RLS
    const { data: gymData, error } = await supabaseAdmin
      .from('gyms')
      .select('id, name')
      .eq('id', gym_id)
      .single();

    if (error) {
      console.error('Error fetching gym:', error);
      return new Response(
        JSON.stringify({ error: 'Failed to fetch gym data', details: error.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!gymData) {
      return new Response(
        JSON.stringify({ error: 'Gym not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Successfully fetched gym:', gymData);

    return new Response(
      JSON.stringify({ 
        gym_id: gymData.id,
        gym_name: gymData.name 
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('Unexpected error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});