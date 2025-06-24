
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { user_id, email, first_name, last_name, gym_name, staff_signup_code, parent_signup_code } = await req.json()

    console.log('Creating gym for user:', user_id, 'with gym name:', gym_name)
    console.log('Staff signup code:', staff_signup_code)
    console.log('Parent signup code:', parent_signup_code)

    // Create gym with both signup codes
    const { data: gymData, error: gymError } = await supabaseClient
      .from('gyms')
      .insert({
        name: gym_name,
        created_by: user_id,
        signup_code: staff_signup_code,
        parent_signup_code: parent_signup_code
      })
      .select()
      .single()

    if (gymError) {
      console.error('Error creating gym:', gymError)
      throw gymError
    }

    console.log('Gym created successfully:', gymData)

    // Insert user into public.users table
    const { data: userData, error: userError } = await supabaseClient
      .from('users')
      .insert({
        id: user_id,
        email: email,
        first_name: first_name,
        last_name: last_name,
        role: 'admin',
        gym_id: gymData.id
      })
      .select()
      .single()

    if (userError) {
      console.error('Error creating user profile:', userError)
      throw userError
    }

    console.log('User profile created successfully:', userData)

    return new Response(
      JSON.stringify({ 
        success: true, 
        gym_id: gymData.id,
        staff_signup_code: staff_signup_code,
        parent_signup_code: parent_signup_code
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    )
  } catch (error) {
    console.error('Error in create_gym_on_admin_signup:', error)
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message 
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      },
    )
  }
})
