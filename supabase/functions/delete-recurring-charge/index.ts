import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const authHeader = req.headers.get('Authorization')!;
    
    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader } }
    });

    // Authenticate user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      console.error('Authentication error:', authError);
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get user's role and gym_id
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('role, gym_id')
      .eq('id', user.id)
      .single();

    if (userError || !userData || userData.role !== 'admin') {
      return new Response(
        JSON.stringify({ error: 'Only admins can delete recurring charges' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse request
    const { id, hard_delete } = await req.json();
    console.log('Deleting recurring charge:', id, 'Hard delete:', hard_delete);

    if (!id) {
      return new Response(
        JSON.stringify({ error: 'Recurring charge ID required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify the recurring charge belongs to the gym
    const { data: existingCharge, error: checkError } = await supabase
      .from('recurring_charges')
      .select('id')
      .eq('id', id)
      .eq('gym_id', userData.gym_id)
      .single();

    if (checkError || !existingCharge) {
      return new Response(
        JSON.stringify({ error: 'Recurring charge not found or unauthorized' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (hard_delete) {
      // Hard delete
      const { error: deleteError } = await supabase
        .from('recurring_charges')
        .delete()
        .eq('id', id);

      if (deleteError) {
        console.error('Error deleting recurring charge:', deleteError);
        return new Response(
          JSON.stringify({ error: 'Failed to delete recurring charge', details: deleteError.message }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    } else {
      // Soft delete (set is_active to false)
      const { error: updateError } = await supabase
        .from('recurring_charges')
        .update({ is_active: false })
        .eq('id', id);

      if (updateError) {
        console.error('Error deactivating recurring charge:', updateError);
        return new Response(
          JSON.stringify({ error: 'Failed to deactivate recurring charge', details: updateError.message }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    console.log('Recurring charge deleted successfully:', id);

    return new Response(
      JSON.stringify({ success: true }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in delete-recurring-charge function:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
