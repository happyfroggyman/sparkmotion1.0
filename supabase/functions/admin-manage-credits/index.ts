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
    
    // Get admin user from auth header
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: corsHeaders }
      );
    }

    const { targetUserId, amount, reason, transactionType = 'admin_adjustment' } = await req.json();

    // Validate inputs
    if (!targetUserId || !amount || !reason) {
      return new Response(
        JSON.stringify({ error: 'Target user ID, amount, and reason are required' }),
        { status: 400, headers: corsHeaders }
      );
    }

    if (typeof amount !== 'number') {
      return new Response(
        JSON.stringify({ error: 'Amount must be a valid number' }),
        { status: 400, headers: corsHeaders }
      );
    }

    // Get admin user data and verify role
    const { data: adminData, error: adminError } = await supabaseClient
      .from('users')
      .select('id, gym_id, role, first_name, last_name')
      .eq('id', user.id)
      .single();

    if (adminError || !adminData || adminData.role !== 'admin') {
      return new Response(
        JSON.stringify({ error: 'Admin access required' }),
        { status: 403, headers: corsHeaders }
      );
    }

    // Get target user data and verify they're in the same gym
    const { data: targetUserData, error: targetUserError } = await supabaseClient
      .from('users')
      .select('id, gym_id, first_name, last_name, role')
      .eq('id', targetUserId)
      .single();

    if (targetUserError || !targetUserData) {
      return new Response(
        JSON.stringify({ error: 'Target user not found' }),
        { status: 404, headers: corsHeaders }
      );
    }

    if (targetUserData.gym_id !== adminData.gym_id) {
      return new Response(
        JSON.stringify({ error: 'Can only manage credits for users in your gym' }),
        { status: 403, headers: corsHeaders }
      );
    }

    // Get current balance
    const { data: currentBalanceData } = await supabaseClient
      .from('gym_credits_balance')
      .select('balance')
      .eq('user_id', targetUserId)
      .single();

    const currentBalance = currentBalanceData?.balance || 0;
    const newBalance = currentBalance + amount;

    // Validate that removal won't create excessive negative balance (optional limit)
    if (amount < 0 && newBalance < -1000) {
      return new Response(
        JSON.stringify({ error: 'Credit removal would create excessive negative balance' }),
        { status: 400, headers: corsHeaders }
      );
    }

    // Create credit transaction with admin details
    const { data: creditData, error: creditError } = await supabaseClient
      .from('gym_credits')
      .insert({
        user_id: targetUserId,
        gym_id: adminData.gym_id,
        amount: Math.abs(amount),
        type: amount > 0 ? 'earned' : 'redeemed',
        source: transactionType,
        description: `Admin ${amount > 0 ? 'added' : 'removed'} credits - ${reason} (by ${adminData.first_name} ${adminData.last_name})`,
        order_id: null,
        admin_user_id: adminData.id,
        admin_reason: reason
      })
      .select()
      .single();

    if (creditError) {
      console.error('Error managing credits:', creditError);
      return new Response(
        JSON.stringify({ error: 'Failed to manage credits', details: creditError.message }),
        { status: 500, headers: corsHeaders }
      );
    }

    // Get updated balance
    const { data: updatedBalanceData } = await supabaseClient
      .from('gym_credits_balance')
      .select('balance')
      .eq('user_id', targetUserId)
      .single();

    // Log the admin action
    console.log(`Admin credit management: ${adminData.first_name} ${adminData.last_name} (${adminData.id}) ${amount > 0 ? 'added' : 'removed'} $${Math.abs(amount)} to/from ${targetUserData.first_name} ${targetUserData.last_name} (${targetUserId}). Reason: ${reason}`);

    return new Response(
      JSON.stringify({
        success: true,
        transaction: creditData,
        previousBalance: currentBalance,
        newBalance: updatedBalanceData?.balance || newBalance,
        adminAction: {
          adminId: adminData.id,
          adminName: `${adminData.first_name} ${adminData.last_name}`,
          targetUserId: targetUserId,
          targetUserName: `${targetUserData.first_name} ${targetUserData.last_name}`,
          amount: amount,
          reason: reason,
          timestamp: new Date().toISOString()
        }
      }),
      { headers: corsHeaders }
    );

  } catch (error) {
    console.error('Error in admin-manage-credits:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: corsHeaders }
    );
  }
});