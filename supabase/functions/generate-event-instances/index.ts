
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    // Get Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || ''
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Calculate date range for generating instances (current date to 4 weeks ahead)
    const today = new Date()
    const fourWeeksLater = new Date(today)
    fourWeeksLater.setDate(fourWeeksLater.getDate() + 28)

    // Format dates for the function call
    const startDate = today.toISOString().split('T')[0]
    const endDate = fourWeeksLater.toISOString().split('T')[0]

    console.log(`Generating event instances from ${startDate} to ${endDate}`)

    // Call the database function to generate event instances
    const { data, error } = await supabase.rpc('generate_event_instances', {
      start_date: startDate,
      end_date: endDate
    })

    if (error) throw error

    console.log(`Generated ${data} new event instances`)

    // Cleanup expired event instances
    const { data: cleanupData, error: cleanupError } = await supabase.rpc('cleanup_expired_event_instances')
    
    if (cleanupError) throw cleanupError
    
    console.log(`Cleaned up ${cleanupData} expired event instances`)

    return new Response(
      JSON.stringify({ 
        message: 'Event instances generated and expired instances cleaned up',
        generated: data,
        cleaned: cleanupData
      }),
      { 
        headers: { 
          ...corsHeaders,
          'Content-Type': 'application/json' 
        },
        status: 200 
      }
    )
  } catch (error) {
    console.error('Error:', error.message)
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        headers: { 
          ...corsHeaders,
          'Content-Type': 'application/json'
        },
        status: 500 
      }
    )
  }
})
