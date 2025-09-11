import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    
    // Get the Authorization header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      console.error('No authorization header provided');
      return new Response(
        JSON.stringify({ error: 'Authorization header is required' }),
        { 
          status: 401, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Create Supabase client with user's token
    const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: { Authorization: authHeader },
      },
    });

    // Verify the user is authenticated
    const { data: { user }, error: authError } = await supabaseUser.auth.getUser();
    
    if (authError || !user) {
      console.error('Authentication failed:', authError);
      return new Response(
        JSON.stringify({ error: 'Authentication failed' }),
        { 
          status: 401, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    console.log('Authenticated user:', user.id);

    // Get user's gym_id from user metadata
    const gymId = user.user_metadata?.gym_id;
    if (!gymId) {
      console.error('No gym_id found in user metadata');
      return new Response(
        JSON.stringify({ error: 'Gym ID not found' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Query subscription status
    const { data: subscription, error: subError } = await supabaseUser
      .from('subscriptions')
      .select('status, plan, trial_end')
      .eq('user_id', user.id)
      .eq('gym_id', gymId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (subError) {
      console.error('Error querying subscription:', subError);
      return new Response(
        JSON.stringify({ error: 'Failed to check subscription status' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    if (!subscription) {
      console.log('No subscription found for user:', user.id);
      return new Response(
        JSON.stringify({ 
          hasSubscription: false,
          isActive: false,
          isTrialExpired: false
        }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Check if trial is expired
    const isTrialExpired = subscription.status === 'trialing' && 
                          subscription.trial_end && 
                          new Date(subscription.trial_end) < new Date();
    
    const isActive = (subscription.status === 'active' || subscription.status === 'trialing') && !isTrialExpired;

    console.log('Subscription status check result:', {
      subscription,
      isActive,
      isTrialExpired,
      currentDate: new Date().toISOString()
    });

    return new Response(
      JSON.stringify({
        hasSubscription: true,
        isActive,
        isTrialExpired,
        subscription: {
          status: subscription.status,
          plan: subscription.plan,
          trial_end: subscription.trial_end
        }
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('Error in get-subscription-status:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});