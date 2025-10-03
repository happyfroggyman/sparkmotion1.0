import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RecurringChargeRequest {
  charge_name: string;
  description?: string;
  amount: number;
  frequency: 'weekly' | 'bi-weekly' | 'monthly' | 'custom';
  custom_interval_days?: number;
  student_ids: string[];
  start_date: string;
  end_date?: string;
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

    if (userError || !userData) {
      console.error('Error fetching user data:', userError);
      return new Response(
        JSON.stringify({ error: 'Failed to fetch user data' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (userData.role !== 'admin') {
      console.error('User is not an admin');
      return new Response(
        JSON.stringify({ error: 'Only admins can create recurring charges' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse request
    const body: RecurringChargeRequest = await req.json();
    console.log('Creating recurring charge:', body);

    // Validate required fields
    if (!body.charge_name || !body.amount || !body.frequency || !body.student_ids?.length || !body.start_date) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate frequency
    if (body.frequency === 'custom' && !body.custom_interval_days) {
      return new Response(
        JSON.stringify({ error: 'custom_interval_days required for custom frequency' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify all students belong to the gym
    const { data: students, error: studentsError } = await supabase
      .from('students')
      .select('id')
      .eq('gym_id', userData.gym_id)
      .in('id', body.student_ids);

    if (studentsError) {
      console.error('Error verifying students:', studentsError);
      return new Response(
        JSON.stringify({ error: 'Failed to verify students' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (students.length !== body.student_ids.length) {
      return new Response(
        JSON.stringify({ error: 'Some students do not belong to your gym' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Calculate next_charge_date
    const startDate = new Date(body.start_date);
    const nextChargeDate = startDate;

    // Create the recurring charge
    const { data: recurringCharge, error: insertError } = await supabase
      .from('recurring_charges')
      .insert({
        gym_id: userData.gym_id,
        created_by: user.id,
        charge_name: body.charge_name,
        description: body.description,
        amount: body.amount,
        frequency: body.frequency,
        custom_interval_days: body.custom_interval_days,
        student_ids: body.student_ids,
        start_date: body.start_date,
        end_date: body.end_date,
        next_charge_date: nextChargeDate.toISOString().split('T')[0],
        is_active: true,
      })
      .select()
      .single();

    if (insertError) {
      console.error('Error creating recurring charge:', insertError);
      return new Response(
        JSON.stringify({ error: 'Failed to create recurring charge', details: insertError.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Recurring charge created successfully:', recurringCharge.id);

    return new Response(
      JSON.stringify({ 
        success: true, 
        recurring_charge: recurringCharge 
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in create-recurring-charge function:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
