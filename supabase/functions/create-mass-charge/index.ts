import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface MassChargeRequest {
  student_ids: string[];
  amount: number;
  description: string;
  due_date?: string;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    // Get the authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabaseClient.auth.getUser();

    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    // Get user details to verify admin and gym_id
    const { data: userData, error: userError } = await supabaseClient
      .from('users')
      .select('role, gym_id')
      .eq('id', user.id)
      .single();

    if (userError || !userData) {
      throw new Error('User not found');
    }

    if (userData.role !== 'admin') {
      throw new Error('Only admins can create mass charges');
    }

    const { student_ids, amount, description, due_date } = await req.json() as MassChargeRequest;

    // Validate input
    if (!student_ids || student_ids.length === 0) {
      throw new Error('No students selected');
    }

    if (!amount || amount <= 0) {
      throw new Error('Invalid amount');
    }

    if (!description || description.trim().length === 0) {
      throw new Error('Description is required');
    }

    // Verify all students belong to the gym
    const { data: students, error: studentsError } = await supabaseClient
      .from('students')
      .select('id, parent_id, first_name, last_name')
      .in('id', student_ids)
      .eq('gym_id', userData.gym_id);

    if (studentsError) {
      throw new Error('Error verifying students: ' + studentsError.message);
    }

    if (!students || students.length !== student_ids.length) {
      throw new Error('Some students do not belong to your gym');
    }

    // Call the database function to process the mass charge
    const { data: batchId, error: processingError } = await supabaseClient
      .rpc('process_mass_charge', {
        p_gym_id: userData.gym_id,
        p_student_ids: student_ids,
        p_amount: amount,
        p_description: description,
        p_created_by: user.id,
        p_due_date: due_date || null,
      });

    if (processingError) {
      console.error('Processing error:', processingError);
      throw new Error('Error processing mass charge: ' + processingError.message);
    }

    // Get the created batch details
    const { data: batch, error: batchError } = await supabaseClient
      .from('charge_batches')
      .select('*')
      .eq('id', batchId)
      .single();

    if (batchError) {
      console.error('Error fetching batch:', batchError);
    }

    return new Response(
      JSON.stringify({
        success: true,
        batch_id: batchId,
        batch: batch,
        students_charged: students.length,
        total_amount: amount * students.length,
        message: `Successfully charged ${students.length} students`,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Error in create-mass-charge:', error);
    return new Response(
      JSON.stringify({
        error: error.message || 'An unexpected error occurred',
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    );
  }
});
