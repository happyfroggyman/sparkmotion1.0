
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4"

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

    // Calculate date range (current date to 6 months in the future)
    const startDate = new Date()
    const endDate = new Date(startDate)
    endDate.setMonth(endDate.getMonth() + 6) // 6 months

    // Format dates for the function call
    const startDateStr = startDate.toISOString().split('T')[0]
    const endDateStr = endDate.toISOString().split('T')[0]

    console.log(`Generating event instances from ${startDateStr} to ${endDateStr}`)

    // Call the database function to generate event instances
    const { data, error } = await supabase.rpc('generate_event_instances', {
      start_date_param: startDateStr,
      end_date_param: endDateStr
    })

    if (error) {
      console.error('Error generating event instances:', error)
      throw error
    }

    console.log(`Generated ${data} new event instances`)

    // Simplified approach - just generate instances without cleanup dependencies
    console.log('Event instances generation completed successfully')

    return new Response(
      JSON.stringify({ 
        success: true,
        generated: data,
        message: `Generated ${data} event instances` 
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
      JSON.stringify({ 
        success: false,
        error: error.message 
      }),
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
