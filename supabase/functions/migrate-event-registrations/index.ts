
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

    console.log('Starting migration of event registrations')

    // 1. Get all non-recurring events that need instances
    const { data: eventsWithoutInstances, error: eventsError } = await supabase
      .from('events')
      .select('id, date, start_time, end_time')
      .eq('is_recurring', false)
      .not('date', 'is', null);

    if (eventsError) throw eventsError;
    
    console.log(`Found ${eventsWithoutInstances?.length || 0} non-recurring events that may need instances`);

    // 2. For each event, check if it has an instance already and create one if needed
    let createdInstancesCount = 0;
    for (const event of eventsWithoutInstances || []) {
      const { data: existingInstance, error: checkError } = await supabase
        .from('event_instances')
        .select('id')
        .eq('event_id', event.id)
        .maybeSingle();
        
      if (checkError) throw checkError;
      
      if (!existingInstance) {
        // Create a new instance for this event
        const { data: newInstance, error: createError } = await supabase
          .from('event_instances')
          .insert({
            event_id: event.id,
            date: event.date,
            start_time: event.start_time,
            end_time: event.end_time
          })
          .select()
          .single();
          
        if (createError) throw createError;
        
        createdInstancesCount++;
        console.log(`Created instance for event ${event.id}: ${newInstance.id}`);
      }
    }
    
    console.log(`Created ${createdInstancesCount} new event instances`);
    
    // 3. Update registrations for non-recurring events to point to their instances
    const { data: updateResult, error: updateError } = await supabase
      .rpc('migrate_event_registrations_to_instances');
      
    if (updateError) throw updateError;
    
    console.log(`Updated ${updateResult || 0} event registrations to link to their instances`);

    return new Response(
      JSON.stringify({ 
        message: 'Event registrations migration completed',
        created_instances: createdInstancesCount,
        updated_registrations: updateResult || 0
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
