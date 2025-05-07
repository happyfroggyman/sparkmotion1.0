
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

    // Calculate date range (current date to 4 weeks in the future)
    const startDate = new Date()
    const endDate = new Date(startDate)
    endDate.setDate(endDate.getDate() + 60) // 2 months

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

    // Run the migration function to associate existing registrations with instances
    const { data: migrateData, error: migrateError } = await supabase.rpc('migrate_event_registrations_to_instances')
    
    if (migrateError) {
      console.error('Error migrating registrations:', migrateError)
      throw migrateError
    }
    
    console.log(`Migrated ${migrateData} event registrations to instances`)

    return new Response(
      JSON.stringify({ 
        success: true,
        generated: data,
        migrated: migrateData,
        message: `Generated ${data} event instances and migrated ${migrateData} registrations` 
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
