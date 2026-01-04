import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[FINALIZE-ENROLLMENT] ${step}${detailsStr}`);
};

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { session_id, token } = await req.json();
    
    logStep("Request received", { session_id, hasToken: !!token });
    
    if (!session_id || !token) {
      return new Response(
        JSON.stringify({ error: 'Missing session_id or token parameter' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Create Supabase client with service role key for bypassing RLS
    const supabaseServiceRole = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Fetch pending enrollments for this session and verify token
    const { data: pendingEnrollments, error: fetchError } = await supabaseServiceRole
      .from('pending_enrollments')
      .select('*')
      .eq('session_id', session_id)
      .eq('enrollment_token', token);

    if (fetchError) {
      logStep("Error fetching pending enrollments", { error: fetchError });
      return new Response(
        JSON.stringify({ error: 'Failed to fetch pending enrollments' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    if (!pendingEnrollments || pendingEnrollments.length === 0) {
      logStep("No matching pending enrollments found - invalid token or already processed");
      return new Response(
        JSON.stringify({ 
          error: 'Invalid or expired token - enrollment may have already been processed'
        }),
        { 
          status: 403, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    logStep("Found pending enrollments", { count: pendingEnrollments.length });

    // Check for existing active enrollments to prevent duplicates
    const uniqueStudentIds = [...new Set(pendingEnrollments.map(pe => pe.student_id))];
    const uniqueClassIds = [...new Set(pendingEnrollments.map(pe => pe.class_id))];
    const uniqueGymIds = [...new Set(pendingEnrollments.map(pe => pe.gym_id))];

    const { data: existingEnrollments, error: checkError } = await supabaseServiceRole
      .from('enrollments')
      .select('student_id, class_id, gym_id')
      .in('student_id', uniqueStudentIds)
      .in('class_id', uniqueClassIds)
      .in('gym_id', uniqueGymIds)
      .eq('active', true);

    if (checkError) {
      logStep("Error checking existing enrollments", { error: checkError });
      return new Response(
        JSON.stringify({ error: 'Failed to verify enrollment status' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Filter out enrollments that already exist
    const enrollmentsToCreate = pendingEnrollments.filter(pe => {
      const exists = existingEnrollments?.some(existing => 
        existing.student_id === pe.student_id && 
        existing.class_id === pe.class_id && 
        existing.gym_id === pe.gym_id
      );
      return !exists;
    }).map(pe => ({
      student_id: pe.student_id,
      class_id: pe.class_id,
      gym_id: pe.gym_id,
      start_date: new Date().toISOString().split('T')[0],
      active: true
    }));

    if (enrollmentsToCreate.length === 0) {
      logStep("All enrollments already exist, cleaning up pending");
      
      // Still clean up the pending enrollments
      await supabaseServiceRole
        .from('pending_enrollments')
        .delete()
        .eq('session_id', session_id);
        
      return new Response(
        JSON.stringify({ 
          success: true, 
          enrollments: [], 
          message: 'All enrollments already exist - no duplicate enrollments created'
        }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    logStep("Creating enrollments", { count: enrollmentsToCreate.length });

    const { data: createdEnrollments, error: enrollmentError } = await supabaseServiceRole
      .from('enrollments')
      .insert(enrollmentsToCreate)
      .select();

    if (enrollmentError) {
      logStep("Error creating enrollments", { error: enrollmentError });
      return new Response(
        JSON.stringify({ error: 'Failed to create enrollments: ' + enrollmentError.message }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    logStep("Successfully created enrollments", { count: createdEnrollments?.length });

    // Check if any registration fees need to be recorded
    for (const enrollment of pendingEnrollments) {
      // Only process if this enrollment was just created
      const wasCreated = enrollmentsToCreate.some(etc => 
        etc.student_id === enrollment.student_id && etc.class_id === enrollment.class_id
      );
      
      if (!wasCreated) continue;

      // Get class details to check for registration fee
      const { data: classData, error: classError } = await supabaseServiceRole
        .from('classes')
        .select('registration_fee, registration_fee_required')
        .eq('id', enrollment.class_id)
        .single();
        
      if (classError || !classData?.registration_fee_required) {
        continue;
      }

      // Check if student already has a registration record
      const { data: existingReg } = await supabaseServiceRole
        .from('student_class_registrations')
        .select('id')
        .eq('student_id', enrollment.student_id)
        .eq('class_id', enrollment.class_id)
        .single();

      // If no existing registration and fee was required, create the record
      if (!existingReg && classData.registration_fee > 0) {
        const { error: regError } = await supabaseServiceRole
          .from('student_class_registrations')
          .insert({
            student_id: enrollment.student_id,
            class_id: enrollment.class_id,
            gym_id: enrollment.gym_id,
            amount_paid: classData.registration_fee,
            session_id: session_id,
            paid_at: new Date().toISOString()
          });

        if (regError) {
          logStep("Error recording registration fee", { error: regError });
        } else {
          logStep("Recorded registration fee", { 
            amount: classData.registration_fee, 
            studentId: enrollment.student_id 
          });
        }
      }
    }

    // Clean up pending enrollments
    const { error: cleanupError } = await supabaseServiceRole
      .from('pending_enrollments')
      .delete()
      .eq('session_id', session_id);

    if (cleanupError) {
      logStep("Error cleaning up pending enrollments", { error: cleanupError });
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        enrollments: createdEnrollments,
        message: `Successfully enrolled ${createdEnrollments?.length} student(s) in class(es)`
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    logStep("Unexpected error", { error: String(error) });
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
