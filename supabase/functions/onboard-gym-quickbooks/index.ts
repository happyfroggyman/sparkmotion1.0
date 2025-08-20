import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

console.log("QuickBooks onboarding function started")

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
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    )

    // Get the user from Supabase Auth
    const {
      data: { user },
      error: userError,
    } = await supabaseClient.auth.getUser()

    if (userError || !user) {
      console.error('Authentication error:', userError)
      return new Response(
        JSON.stringify({ error: 'Authentication error' }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }, 
          status: 401 
        }
      )
    }

    const { gymId } = await req.json()
    console.log('QuickBooks onboarding request for gym:', gymId, 'by user:', user.id)

    if (!gymId) {
      console.error('No gym ID provided')
      return new Response(
        JSON.stringify({ error: 'Gym ID is required' }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }, 
          status: 400 
        }
      )
    }

    // Verify user belongs to this gym and has admin role
    const { data: userData, error: userDataError } = await supabaseClient
      .from('users')
      .select('role, gym_id')
      .eq('id', user.id)
      .single()

    if (userDataError || !userData) {
      console.error('Error fetching user data:', userDataError)
      return new Response(
        JSON.stringify({ error: 'User not found' }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }, 
          status: 404 
        }
      )
    }

    if (userData.role !== 'admin' || userData.gym_id !== gymId) {
      console.error('User is not admin or does not belong to gym:', { 
        userRole: userData.role, 
        userGymId: userData.gym_id, 
        requestedGymId: gymId 
      })
      return new Response(
        JSON.stringify({ error: 'Insufficient permissions' }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }, 
          status: 403 
        }
      )
    }

    // Get QuickBooks credentials from environment
    const QB_CLIENT_ID = Deno.env.get('QB_CLIENT_ID')
    const QB_CLIENT_SECRET = Deno.env.get('QB_CLIENT_SECRET')

    if (!QB_CLIENT_ID || !QB_CLIENT_SECRET) {
      console.error('QuickBooks credentials not configured')
      return new Response(
        JSON.stringify({ error: 'QuickBooks is not configured' }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }, 
          status: 500 
        }
      )
    }

    // Create or update QuickBooks account record
    const { data: existingAccount } = await supabaseClient
      .from('gym_quickbooks_accounts')
      .select('id')
      .eq('gym_id', gymId)
      .maybeSingle()

    if (!existingAccount) {
      const { error: insertError } = await supabaseClient
        .from('gym_quickbooks_accounts')
        .insert({
          gym_id: gymId,
          onboarding_completed: false,
          account_status: 'pending'
        })

      if (insertError) {
        console.error('Error creating QuickBooks account record:', insertError)
        return new Response(
          JSON.stringify({ error: 'Failed to create QuickBooks account record' }),
          { 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }, 
            status: 500 
          }
        )
      }
    }

    // Generate QuickBooks OAuth URL
    const baseUrl = 'https://appcenter.intuit.com/connect/oauth2'
    const redirectUri = `${Deno.env.get('SUPABASE_URL')}/functions/v1/quickbooks-callback`
    const scope = 'com.intuit.quickbooks.accounting'
    const state = gymId // Use gym ID as state to identify the gym after callback

    const authUrl = `${baseUrl}?` + new URLSearchParams({
      client_id: QB_CLIENT_ID,
      scope: scope,
      redirect_uri: redirectUri,
      response_type: 'code',
      access_type: 'offline',
      state: state
    }).toString()

    console.log('Generated QuickBooks auth URL for gym:', gymId)

    return new Response(
      JSON.stringify({ url: authUrl }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }, 
        status: 200 
      }
    )

  } catch (error) {
    console.error('QuickBooks onboarding error:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }, 
        status: 500 
      }
    )
  }
})