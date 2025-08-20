import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Helper logging function for debugging
const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[PAYPAL-ONBOARD] ${step}${detailsStr}`);
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logStep("Function started");
    
    const PAYPAL_CLIENT_ID = Deno.env.get('PAYPAL_CLIENT_ID');
    const PAYPAL_CLIENT_SECRET = Deno.env.get('PAYPAL_CLIENT_SECRET');
    
    if (!PAYPAL_CLIENT_ID || !PAYPAL_CLIENT_SECRET) {
      throw new Error('PayPal credentials not configured');
    }
    logStep("PayPal credentials verified");

    // Create Supabase client with service role key for database operations
    const supabaseService = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    // Parse request body
    const { gymId } = await req.json();
    if (!gymId) {
      throw new Error('Gym ID is required');
    }
    logStep("Request parsed", { gymId });

    // Get PayPal access token
    const tokenData = `grant_type=client_credentials`;
    const authString = btoa(`${PAYPAL_CLIENT_ID}:${PAYPAL_CLIENT_SECRET}`);
    
    logStep("Requesting PayPal access token");
    const tokenResponse = await fetch('https://api-m.sandbox.paypal.com/v1/oauth2/token', {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${authString}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: tokenData,
    });

    if (!tokenResponse.ok) {
      const error = await tokenResponse.text();
      logStep("PayPal token request failed", { status: tokenResponse.status, error });
      throw new Error(`PayPal authentication failed: ${error}`);
    }

    const tokenResult = await tokenResponse.json();
    const accessToken = tokenResult.access_token;
    logStep("PayPal access token obtained");

    // Create partner referral
    const referralData = {
      tracking_id: gymId,
      operations: [{
        operation: 'API_INTEGRATION',
        api_integration_preference: {
          rest_api_integration: {
            integration_method: 'PAYPAL',
            integration_type: 'THIRD_PARTY',
            third_party_details: {
              features: ['PAYMENT', 'REFUND']
            }
          }
        }
      }],
      products: ['EXPRESS_CHECKOUT'],
      legal_consents: [{
        type: 'SHARE_DATA_CONSENT',
        granted: true
      }],
      web_experience_preference: {
        partner_logo_url: `${req.headers.get('origin')}/logo.png`,
        return_url: `${req.headers.get('origin')}/classes?tab=payment&paypal_success=true`,
        return_url_description: 'Return to SparkMotion',
        action_renewal_url: `${req.headers.get('origin')}/classes?tab=payment`
      }
    };

    logStep("Creating PayPal partner referral", { trackingId: gymId });
    const referralResponse = await fetch('https://api-m.sandbox.paypal.com/v2/customer/partner-referrals', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(referralData),
    });

    if (!referralResponse.ok) {
      const error = await referralResponse.text();
      logStep("PayPal referral creation failed", { status: referralResponse.status, error });
      throw new Error(`PayPal referral creation failed: ${error}`);
    }

    const referralResult = await referralResponse.json();
    logStep("PayPal referral created", { partnerReferralId: referralResult.partner_referral_id });

    // Find the action URL
    const actionLink = referralResult.links?.find((link: any) => link.rel === 'action_url');
    if (!actionLink) {
      logStep("No action URL found in referral response", { links: referralResult.links });
      throw new Error('No onboarding URL provided by PayPal');
    }

    const onboardingUrl = actionLink.href;
    logStep("Onboarding URL obtained", { url: onboardingUrl });

    // Store the PayPal account record in database
    const { error: insertError } = await supabaseService
      .from('gym_paypal_accounts')
      .upsert({
        gym_id: gymId,
        paypal_account_id: referralResult.partner_referral_id,
        onboarding_completed: false,
        account_status: 'pending',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'gym_id'
      });

    if (insertError) {
      logStep("Database insert failed", { error: insertError });
      throw new Error(`Database error: ${insertError.message}`);
    }

    logStep("PayPal account record created/updated in database");

    return new Response(JSON.stringify({ 
      url: onboardingUrl,
      partner_referral_id: referralResult.partner_referral_id
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR in PayPal onboarding", { message: errorMessage });
    
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});