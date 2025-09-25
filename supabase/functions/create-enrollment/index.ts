import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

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
    const { session_id } = await req.json();
    
    if (!session_id) {
      return new Response(
        JSON.stringify({ error: 'Missing session_id parameter' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Get the authorization header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { 
          status: 401, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Create Supabase client with service role key for bypassing RLS
    const supabaseServiceRole = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Create regular client for user authentication
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    );

    // Verify the user's JWT token
    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (authError || !user) {
      console.error('Authentication error:', authError);
      return new Response(
        JSON.stringify({ error: 'Invalid authentication' }),
        { 
          status: 401, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    console.log('Processing enrollment for user:', user.id, 'session:', session_id);

    // Fetch pending enrollments for this session
    const { data: pendingEnrollments, error: fetchError } = await supabaseServiceRole
      .from('pending_enrollments')
      .select('*')
      .eq('session_id', session_id);

    if (fetchError) {
      console.error('Error fetching pending enrollments:', fetchError);
      return new Response(
        JSON.stringify({ error: 'Failed to fetch pending enrollments' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    if (!pendingEnrollments || pendingEnrollments.length === 0) {
      console.log('No pending enrollments found - likely already processed');
      return new Response(
        JSON.stringify({ 
          success: true, 
          enrollments: [], 
          message: 'No pending enrollments found - enrollment may have already been processed successfully'
        }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    console.log('Found pending enrollments:', pendingEnrollments.length);

    // Verify that all students belong to the requesting user
    const studentIds = pendingEnrollments.map(pe => pe.student_id);
    const { data: students, error: studentsError } = await supabaseServiceRole
      .from('students')
      .select('id, parent_id')
      .in('id', studentIds);

    if (studentsError) {
      console.error('Error fetching students:', studentsError);
      return new Response(
        JSON.stringify({ error: 'Failed to verify student ownership' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Check if all students belong to the requesting user
    const unauthorizedStudents = students?.filter(s => s.parent_id !== user.id);
    if (unauthorizedStudents && unauthorizedStudents.length > 0) {
      console.error('Unauthorized student access attempted:', unauthorizedStudents);
      return new Response(
        JSON.stringify({ error: 'Unauthorized: You can only enroll your own children' }),
        { 
          status: 403, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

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
      console.error('Error checking existing enrollments:', checkError);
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
      start_date: new Date().toISOString().split('T')[0], // Today's date
      active: true
    }));

    if (enrollmentsToCreate.length === 0) {
      console.log('All enrollments already exist, no new enrollments to create');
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

    console.log('Creating enrollments:', enrollmentsToCreate);

    const { data: createdEnrollments, error: enrollmentError } = await supabaseServiceRole
      .from('enrollments')
      .insert(enrollmentsToCreate)
      .select();

    if (enrollmentError) {
      console.error('Error creating enrollments:', enrollmentError);
      return new Response(
        JSON.stringify({ error: 'Failed to create enrollments: ' + enrollmentError.message }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    console.log('Successfully created enrollments:', createdEnrollments?.length);

    // Check if any registration fees need to be recorded
    const pendingWithRegFees = pendingEnrollments.filter(pe => {
      // Check if this was a class enrollment that might have had a registration fee
      return enrollmentsToCreate.some(etc => 
        etc.student_id === pe.student_id && etc.class_id === pe.class_id
      );
    });

    // For each successful enrollment, check if there was a registration fee charged
    for (const enrollment of pendingWithRegFees) {
      // Get class details to check for registration fee
      const { data: classData, error: classError } = await supabaseServiceRole
        .from('classes')
        .select('registration_fee, registration_fee_required')
        .eq('id', enrollment.class_id)
        .single();
        
      if (classError || !classData.registration_fee_required) {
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
          console.error('Error recording registration fee payment:', regError);
          // Don't fail the whole process, just log the error
        } else {
          console.log(`Recorded registration fee payment: ${classData.registration_fee} for student ${enrollment.student_id} in class ${enrollment.class_id}`);
        }
      }
    }

    // Clean up pending enrollments
    const { error: cleanupError } = await supabaseServiceRole
      .from('pending_enrollments')
      .delete()
      .eq('session_id', session_id);

    if (cleanupError) {
      console.error('Error cleaning up pending enrollments:', cleanupError);
      // Don't fail the request for cleanup errors, just log them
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
    console.error('Unexpected error in create-enrollment:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});