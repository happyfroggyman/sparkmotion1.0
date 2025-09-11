import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    
    // Create Supabase client with service role key for admin operations
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Get user from Authorization header
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      throw new Error('No authorization header')
    }

    // Create client with user's token for authentication
    const supabaseUser = createClient(
      supabaseUrl,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      {
        global: {
          headers: {
            Authorization: authHeader,
          },
        },
      }
    )

    // Verify user authentication
    const { data: { user }, error: authError } = await supabaseUser.auth.getUser()
    if (authError || !user) {
      console.error('Authentication error:', authError)
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { 
          status: 401, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    console.log('Authenticated user:', user.id)

    // Parse request body
    const { gymId } = await req.json()

    if (!gymId) {
      return new Response(
        JSON.stringify({ error: 'Gym ID is required' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Verify gym exists before proceeding (prevents FK errors)
    const { data: gymRecord, error: gymFetchError } = await supabase
      .from('gyms')
      .select('id')
      .eq('id', gymId)
      .maybeSingle();

    if (gymFetchError && gymFetchError.code !== 'PGRST116') {
      console.error('Error verifying gym:', gymFetchError)
      return new Response(
        JSON.stringify({ error: 'Failed to verify gym' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (!gymRecord) {
      return new Response(
        JSON.stringify({ error: 'Gym not found. Please complete setup before starting a trial.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Verify user exists in public.users table
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('id, role, gym_id')
      .eq('id', user.id)
      .maybeSingle()

    if (userError && userError.code !== 'PGRST116') {
      console.error('Error checking user:', userError)
      return new Response(
        JSON.stringify({ error: 'Failed to verify user account' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Create user record if it doesn't exist
    if (!userData) {
      console.log('Creating user record in public.users table...')
      const { error: createUserError } = await supabase
        .from('users')
        .insert({
          id: user.id,
          email: user.email,
          first_name: user.user_metadata?.first_name || '',
          last_name: user.user_metadata?.last_name || '',
          role: user.user_metadata?.role || 'admin',
          gym_id: gymId,
        })

      if (createUserError) {
        console.error('Error creating user record:', createUserError)
        return new Response(
          JSON.stringify({ error: 'Failed to create user account' }),
          { 
            status: 500, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        )
      }
      console.log('User record created successfully')
    }

    // Check for existing subscription
    const { data: existingSubscription, error: fetchError } = await supabase
      .from('subscriptions')
      .select('status, plan')
      .eq('user_id', user.id)
      .eq('gym_id', gymId)
      .maybeSingle()

    if (fetchError && fetchError.code !== 'PGRST116') {
      console.error('Error checking existing subscription:', fetchError)
      return new Response(
        JSON.stringify({ error: 'Failed to check existing subscription' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    if (existingSubscription) {
      console.log('Existing subscription found:', existingSubscription)
      return new Response(
        JSON.stringify({ 
          success: true, 
          existing: true, 
          subscription: existingSubscription 
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Create trial subscription using service role
    const trialEndDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString()
    
    const subscriptionData = {
      user_id: user.id,
      gym_id: gymId,
      stripe_subscription_id: null,
      status: 'trialing',
      plan: 'trial',
      trial_end: trialEndDate,
    }

    console.log('Creating trial subscription:', subscriptionData)

    const { data: insertData, error: insertError } = await supabase
      .from('subscriptions')
      .insert(subscriptionData)
      .select()
      .single()

    if (insertError) {
      console.error('Error creating trial subscription:', insertError)
      return new Response(
        JSON.stringify({ error: `Failed to create trial subscription: ${insertError.message}` }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    console.log('Trial subscription created successfully:', insertData)

    return new Response(
      JSON.stringify({ 
        success: true, 
        subscription: insertData 
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Unexpected error:', error)
    return new Response(
      JSON.stringify({ error: 'An unexpected error occurred' }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})