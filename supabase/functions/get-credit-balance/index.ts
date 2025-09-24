import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get the authorization header from the request
    const authHeader = req.headers.get('Authorization')!;
    
    // Get user from auth header
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: corsHeaders }
      );
    }

    // Get the target user ID from query params or use authenticated user
    const url = new URL(req.url);
    const targetUserId = url.searchParams.get('user_id') || user.id;

    // If requesting another user's data, check if the authenticated user is an admin
    if (targetUserId !== user.id) {
      const { data: userData, error: userError } = await supabaseClient
        .from('users')
        .select('role, gym_id')
        .eq('id', user.id)
        .single();

      if (userError || !userData || userData.role !== 'admin') {
        return new Response(
          JSON.stringify({ error: 'Forbidden' }),
          { status: 403, headers: corsHeaders }
        );
      }

      // Verify that the target user is in the same gym
      const { data: targetUser, error: targetUserError } = await supabaseClient
        .from('users')
        .select('gym_id')
        .eq('id', targetUserId)
        .single();

      if (targetUserError || !targetUser || targetUser.gym_id !== userData.gym_id) {
        return new Response(
          JSON.stringify({ error: 'User not found in your gym' }),
          { status: 404, headers: corsHeaders }
        );
      }
    }

    // Get credit balance
    const { data: balanceData, error: balanceError } = await supabaseClient
      .from('gym_credits_balance')
      .select('balance, updated_at')
      .eq('user_id', targetUserId)
      .maybeSingle();

    if (balanceError) {
      console.error('Error fetching credit balance:', balanceError);
      return new Response(
        JSON.stringify({ error: 'Failed to fetch credit balance' }),
        { status: 500, headers: corsHeaders }
      );
    }

    // Get recent credit transactions
    const { data: transactionsData, error: transactionsError } = await supabaseClient
      .from('gym_credits')
      .select('*')
      .eq('user_id', targetUserId)
      .order('created_at', { ascending: false })
      .limit(5);

    if (transactionsError) {
      console.error('Error fetching credit transactions:', transactionsError);
      return new Response(
        JSON.stringify({ error: 'Failed to fetch credit transactions' }),
        { status: 500, headers: corsHeaders }
      );
    }

    return new Response(
      JSON.stringify({
        balance: balanceData?.balance || 0,
        lastUpdated: balanceData?.updated_at || null,
        recentTransactions: transactionsData || []
      }),
      { headers: corsHeaders }
    );

  } catch (error) {
    console.error('Error in get-credit-balance:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: corsHeaders }
    );
  }
});