
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response('Method not allowed', { 
      status: 405, 
      headers: corsHeaders 
    });
  }

  try {
    const { sqlContent, gymId } = await req.json();
    
    if (!sqlContent || !gymId) {
      return new Response('Missing sqlContent or gymId', { 
        status: 400, 
        headers: corsHeaders 
      });
    }

    console.log('Processing SQL import for gym:', gymId);

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    });

    // Parse SQL content into individual statements
    const statements = sqlContent
      .split(';')
      .map((stmt: string) => stmt.trim())
      .filter((stmt: string) => stmt.length > 0);

    console.log(`Found ${statements.length} SQL statements to process`);

    let processedCount = 0;
    let errorCount = 0;

    for (const statement of statements) {
      try {
        // Process INSERT statements for supported tables
        if (statement.toLowerCase().includes('insert into')) {
          await processInsertStatement(statement, gymId, supabase);
          processedCount++;
        }
      } catch (error) {
        console.error('Error processing statement:', error);
        errorCount++;
      }
    }

    console.log(`Import completed: ${processedCount} processed, ${errorCount} errors`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        processed: processedCount, 
        errors: errorCount 
      }), 
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('Import error:', error);
    return new Response(
      JSON.stringify({ error: `Import failed: ${error.message}` }), 
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});

async function processInsertStatement(statement: string, gymId: string, supabase: any) {
  // Extract table name and values from INSERT statement
  const tableMatch = statement.match(/insert\s+into\s+`?(\w+)`?/i);
  if (!tableMatch) return;

  const tableName = tableMatch[1].toLowerCase();
  console.log('Processing table:', tableName);

  // Define mapping for different source tables to SparkMotion schema
  const tableMappings: Record<string, any> = {
    students: {
      targetTable: 'students',
      fieldMappings: {
        first_name: 'first_name',
        last_name: 'last_name',
        email: 'email',
        phone: 'phone',
        date_of_birth: 'date_of_birth',
        parent_name: 'parent_name',
        parent_email: 'email'
      }
    },
    families: {
      targetTable: 'users',
      fieldMappings: {
        first_name: 'first_name',
        last_name: 'last_name',
        email: 'email',
        phone: 'phone'
      },
      defaultValues: {
        role: 'parent'
      }
    },
    classes: {
      targetTable: 'classes',
      fieldMappings: {
        name: 'name',
        class_name: 'name',
        instructor: 'instructor',
        start_time: 'start_time',
        end_time: 'end_time',
        day_of_week: 'day_of_week',
        max_students: 'max_students'
      },
      defaultValues: {
        gym_id: gymId,
        date: new Date().toISOString().split('T')[0],
        is_recurring: true
      }
    }
  };

  const mapping = tableMappings[tableName];
  if (!mapping) {
    console.log(`No mapping defined for table: ${tableName}`);
    return;
  }

  // Extract values from the INSERT statement
  const valuesMatch = statement.match(/values\s*\((.*)\)/i);
  if (!valuesMatch) return;

  const valuesString = valuesMatch[1];
  const values = parseInsertValues(valuesString);

  // Extract column names from the INSERT statement
  const columnsMatch = statement.match(/\(([\w\s,`]+)\)\s*values/i);
  let columns: string[] = [];
  
  if (columnsMatch) {
    columns = columnsMatch[1]
      .split(',')
      .map(col => col.trim().replace(/`/g, ''));
  }

  // Map the data to SparkMotion schema
  const mappedData: any = { ...mapping.defaultValues };
  
  values.forEach((value: string, index: number) => {
    const sourceColumn = columns[index];
    const targetColumn = mapping.fieldMappings[sourceColumn];
    
    if (targetColumn && value !== 'NULL') {
      // Clean up the value (remove quotes, handle nulls)
      let cleanValue = value.replace(/^['"]|['"]$/g, '');
      if (cleanValue.toLowerCase() === 'null') {
        cleanValue = null;
      }
      mappedData[targetColumn] = cleanValue;
    }
  });

  // Insert the mapped data
  if (Object.keys(mappedData).length > 0) {
    const { error } = await supabase
      .from(mapping.targetTable)
      .insert(mappedData);
    
    if (error) {
      console.error(`Error inserting into ${mapping.targetTable}:`, error);
      throw error;
    }
    
    console.log(`Successfully inserted data into ${mapping.targetTable}`);
  }
}

function parseInsertValues(valuesString: string): string[] {
  const values: string[] = [];
  let current = '';
  let inQuotes = false;
  let quoteChar = '';
  
  for (let i = 0; i < valuesString.length; i++) {
    const char = valuesString[i];
    
    if ((char === '"' || char === "'") && !inQuotes) {
      inQuotes = true;
      quoteChar = char;
      current += char;
    } else if (char === quoteChar && inQuotes) {
      inQuotes = false;
      current += char;
    } else if (char === ',' && !inQuotes) {
      values.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  
  if (current.trim()) {
    values.push(current.trim());
  }
  
  return values;
}
