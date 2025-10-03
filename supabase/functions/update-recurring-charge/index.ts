import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface UpdateRecurringChargeRequest {
  id: string;
  charge_name?: string;
  description?: string;
  amount?: number;
  frequency?: 'weekly' | 'bi-weekly' | 'monthly' | 'custom';
  custom_interval_days?: number;
  student_ids?: string[];
  start_date?: string;
  end_date?: string;
  is_active?: boolean;
}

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
        JSON.stringify({ error: 'Only admins can update recurring charges' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse request
    const body: UpdateRecurringChargeRequest = await req.json();
    console.log('Updating recurring charge:', body.id);

    if (!body.id) {
      return new Response(
        JSON.stringify({ error: 'Recurring charge ID required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify the recurring charge belongs to the gym
    const { data: existingCharge, error: checkError } = await supabase
      .from('recurring_charges')
      .select('*')
      .eq('id', body.id)
      .eq('gym_id', userData.gym_id)
      .single();

    if (checkError || !existingCharge) {
      return new Response(
        JSON.stringify({ error: 'Recurring charge not found or unauthorized' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // If updating students, verify they belong to the gym
    if (body.student_ids) {
      const { data: students, error: studentsError } = await supabase
        .from('students')
        .select('id')
        .eq('gym_id', userData.gym_id)
        .in('id', body.student_ids);

      if (studentsError || students.length !== body.student_ids.length) {
        return new Response(
          JSON.stringify({ error: 'Some students do not belong to your gym' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Build update object
    const updateData: any = {};
    if (body.charge_name !== undefined) updateData.charge_name = body.charge_name;
    if (body.description !== undefined) updateData.description = body.description;
    if (body.amount !== undefined) updateData.amount = body.amount;
    if (body.frequency !== undefined) updateData.frequency = body.frequency;
    if (body.custom_interval_days !== undefined) updateData.custom_interval_days = body.custom_interval_days;
    if (body.student_ids !== undefined) updateData.student_ids = body.student_ids;
    if (body.start_date !== undefined) updateData.start_date = body.start_date;
    if (body.end_date !== undefined) updateData.end_date = body.end_date;
    if (body.is_active !== undefined) updateData.is_active = body.is_active;

    // Update the recurring charge
    const { data: updatedCharge, error: updateError } = await supabase
      .from('recurring_charges')
      .update(updateData)
      .eq('id', body.id)
      .select()
      .single();

    if (updateError) {
      console.error('Error updating recurring charge:', updateError);
      return new Response(
        JSON.stringify({ error: 'Failed to update recurring charge', details: updateError.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Recurring charge updated successfully:', updatedCharge.id);

    return new Response(
      JSON.stringify({ 
        success: true, 
        recurring_charge: updatedCharge 
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in update-recurring-charge function:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
