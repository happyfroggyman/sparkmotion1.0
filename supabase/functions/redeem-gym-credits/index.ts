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

    const { amount, description, orderId } = await req.json();

    if (!amount || amount <= 0) {
      return new Response(
        JSON.stringify({ error: 'Valid amount is required' }),
        { status: 400, headers: corsHeaders }
      );
    }

    // Get user's gym_id and check current balance
    const { data: userData, error: userError } = await supabaseClient
      .from('users')
      .select('gym_id')
      .eq('id', user.id)
      .single();

    if (userError || !userData) {
      return new Response(
        JSON.stringify({ error: 'User not found' }),
        { status: 404, headers: corsHeaders }
      );
    }

    // Check current credit balance
    const { data: balanceData } = await supabaseClient
      .from('gym_credits_balance')
      .select('balance')
      .eq('user_id', user.id)
      .single();

    const currentBalance = balanceData?.balance || 0;

    if (currentBalance < amount) {
      return new Response(
        JSON.stringify({
          error: 'Insufficient credit balance',
          currentBalance,
          requestedAmount: amount
        }),
        { status: 400, headers: corsHeaders }
      );
    }

    // Redeem credits
    const { data: creditData, error: creditError } = await supabaseClient
      .from('gym_credits')
      .insert({
        user_id: user.id,
        gym_id: userData.gym_id,
        amount: amount,
        type: 'redeemed',
        source: 'advance_payment',
        description: description || 'Credits redeemed for payment',
        order_id: orderId || null
      })
      .select()
      .single();

    if (creditError) {
      console.error('Error redeeming credits:', creditError);
      return new Response(
        JSON.stringify({ error: 'Failed to redeem credits' }),
        { status: 500, headers: corsHeaders }
      );
    }

    // Get updated balance
    const { data: updatedBalanceData } = await supabaseClient
      .from('gym_credits_balance')
      .select('balance')
      .eq('user_id', user.id)
      .single();

    return new Response(
      JSON.stringify({
        success: true,
        credit: creditData,
        previousBalance: currentBalance,
        newBalance: updatedBalanceData?.balance || 0,
        redeemedAmount: amount
      }),
      { headers: corsHeaders }
    );

  } catch (error) {
    console.error('Error in redeem-gym-credits:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: corsHeaders }
    );
  }
});