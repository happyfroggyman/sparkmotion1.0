
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Generate a URL-friendly slug from gym name (lowercase, alphanumeric only)
const generateSlug = (name: string): string => {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
};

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

    const { user_id, email, first_name, last_name, gym_name } = await req.json()

    // Always generate unique signup codes on the server to avoid duplicates
    const generateUniqueCode = async (): Promise<string> => {
      const { data, error } = await supabaseClient.rpc('generate_unique_code');
      if (error || !data) {
        // Fallback: random code if RPC unavailable (very unlikely)
        const fallback = Math.random().toString(36).substring(2, 8).toUpperCase();
        console.warn('Falling back to random code generation:', error?.message);
        return fallback;
      }
      return (data as unknown as string).toUpperCase();
    };

    // Create gym with retry on rare duplicate constraint errors
    let gymData: any = null;
    let lastGymError: any = null;
    const baseSlug = generateSlug(gym_name);
    
    for (let attempt = 1; attempt <= 5; attempt++) {
      const staff_signup_code = await generateUniqueCode();
      let parent_signup_code = await generateUniqueCode();
      // Ensure codes differ
      if (parent_signup_code === staff_signup_code) {
        parent_signup_code = await generateUniqueCode();
      }

      // On first attempt, try without suffix. On retry, add a number.
      const slug = attempt === 1 ? baseSlug : `${baseSlug}${attempt}`;

      const { data, error } = await supabaseClient
        .from('gyms')
        .insert({
          name: gym_name,
          slug: slug,
          created_by: user_id,
          signup_code: staff_signup_code,
          parent_signup_code: parent_signup_code
        })
        .select()
        .single();

      if (!error && data) {
        gymData = { ...data, staff_signup_code, parent_signup_code };
        break;
      }

      lastGymError = error;
      console.error(`Error creating gym (attempt ${attempt}):`, error);
      // Retry only on duplicate key (23505 = unique_violation)
      if (error?.code !== '23505') break;
    }

    if (!gymData) {
      throw lastGymError || new Error('Failed to create gym');
    }

    console.log('Gym created successfully:', gymData);

    // Upsert user into public.users table (handles existing row from other flows)
    const { data: userData, error: userError } = await supabaseClient
      .from('users')
      .upsert({
        id: user_id,
        email,
        first_name,
        last_name,
        role: 'admin',
        gym_id: gymData.id
      }, { onConflict: 'id' })
      .select()
      .single();

    if (userError) {
      console.error('Error creating/updating user profile:', userError)
      throw userError
    }

    console.log('User profile ensured successfully:', userData)

    return new Response(
      JSON.stringify({ 
        success: true, 
        gym_id: gymData.id,
        staff_signup_code: gymData.staff_signup_code,
        parent_signup_code: gymData.parent_signup_code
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
