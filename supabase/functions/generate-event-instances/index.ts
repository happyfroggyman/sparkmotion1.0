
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

    // Run the database function to clean up expired instances
    // This is a new step to manage instance lifecycle
    try {
      const { data: cleanupData, error: cleanupError } = await supabase.rpc('cleanup_expired_event_instances')
      
      if (cleanupError) {
        console.error('Error cleaning up expired instances:', cleanupError)
        // Don't throw here, just log the error and continue
      } else {
        console.log(`Cleaned up ${cleanupData} expired event instances`)
      }
    } catch (cleanupError) {
      console.error('Exception during cleanup:', cleanupError)
      // Don't throw here, just log the error and continue
    }

    // Run the migration function to associate existing registrations with instances
    try {
      const { data: migrateData, error: migrateError } = await supabase.rpc('migrate_event_registrations_to_instances')
      
      if (migrateError) {
        console.error('Error migrating registrations:', migrateError)
        // Don't throw here, just log the error and continue
      } else {
        console.log(`Migrated ${migrateData} event registrations to instances`)
      }
    } catch (migrateError) {
      console.error('Exception during migration:', migrateError)
      // Don't throw here, just log the error and continue
    }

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
