
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const authHeader = req.headers.get('Authorization')!
    const token = authHeader.replace('Bearer ', '')
    
    const { data: { user } } = await supabaseClient.auth.getUser(token)
    if (!user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const formData = await req.formData()
    const file = formData.get('file') as File
    const sourceSystem = formData.get('sourceSystem') as string
    const gymId = formData.get('gymId') as string

    if (!file || !sourceSystem || !gymId) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // Validate file type and size
    if (!file.name.endsWith('.sql')) {
      return new Response(JSON.stringify({ error: 'Invalid file type. Only .sql files are allowed.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    if (file.size > 10 * 1024 * 1024) { // 10MB limit
      return new Response(JSON.stringify({ error: 'File size exceeds 10MB limit' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // Create import record
    const { data: importRecord, error: importError } = await supabaseClient
      .from('data_imports')
      .insert({
        gym_id: gymId,
        user_id: user.id,
        filename: file.name,
        file_size: file.size,
        source_system: sourceSystem,
        status: 'processing'
      })
      .select()
      .single()

    if (importError) {
      console.error('Error creating import record:', importError)
      return new Response(JSON.stringify({ error: 'Failed to create import record' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // Read and parse SQL file
    const sqlContent = await file.text()
    
    // Basic SQL parsing and validation
    const statements = sqlContent
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0)

    let processedRecords = 0
    const totalRecords = statements.length
    const errors: string[] = []

    // Update total records
    await supabaseClient
      .from('data_imports')
      .update({ total_records: totalRecords })
      .eq('id', importRecord.id)

    // Process statements in batches
    for (const statement of statements) {
      try {
        // Skip non-INSERT statements for security
        if (!statement.toLowerCase().trim().startsWith('insert')) {
          continue
        }

        // Here you would implement the actual data transformation and insertion
        // For now, we'll simulate processing
        await new Promise(resolve => setTimeout(resolve, 10)) // Simulate processing time
        
        processedRecords++
        
        // Update progress every 10 records
        if (processedRecords % 10 === 0) {
          const progress = Math.round((processedRecords / totalRecords) * 100)
          await supabaseClient
            .from('data_imports')
            .update({ 
              processed_records: processedRecords,
              progress: progress
            })
            .eq('id', importRecord.id)
        }
      } catch (error) {
        errors.push(`Error processing statement: ${statement.substring(0, 100)}... - ${error.message}`)
      }
    }

    // Final update
    const finalStatus = errors.length > 0 ? 'failed' : 'completed'
    await supabaseClient
      .from('data_imports')
      .update({
        status: finalStatus,
        processed_records: processedRecords,
        progress: 100,
        completed_at: new Date().toISOString(),
        error_log: errors.length > 0 ? errors.join('\n') : null
      })
      .eq('id', importRecord.id)

    return new Response(JSON.stringify({
      success: true,
      importId: importRecord.id,
      processedRecords,
      totalRecords,
      errors: errors.length > 0 ? errors : null
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })

  } catch (error) {
    console.error('Import error:', error)
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})
