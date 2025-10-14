import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      {
        global: {
          headers: { Authorization: req.headers.get("Authorization")! },
        },
      }
    );

    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) {
      throw new Error("Unauthorized");
    }

    const { reportId } = await req.json();

    // Fetch the report configuration
    const { data: report, error: reportError } = await supabaseClient
      .from("custom_reports")
      .select("*")
      .eq("id", reportId)
      .single();

    if (reportError || !report) {
      throw new Error("Report not found");
    }

    // Verify user has access to this gym's reports
    const { data: userData } = await supabaseClient
      .from("users")
      .select("gym_id")
      .eq("id", user.id)
      .single();

    if (userData?.gym_id !== report.gym_id) {
      throw new Error("Unauthorized access to report");
    }

    // Build and execute the query
    const result = await executeReport(supabaseClient, report, userData.gym_id);

    // Update last_run_at
    await supabaseClient
      .from("custom_reports")
      .update({ last_run_at: new Date().toISOString() })
      .eq("id", reportId);

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error executing report:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

function buildSelectString(columns: any[], grouping: any): string {
  if (grouping) {
    // Build aggregation query with grouping
    const groupField = grouping.field;
    const aggregations = grouping.aggregations.map((agg: any) => {
      const aggFunc = agg.aggregation;
      const alias = agg.alias || `${aggFunc}_${agg.field}`;
      return `${agg.field}.${aggFunc}().as(${alias})`;
    });
    return `${groupField},${aggregations.join(',')}`;
  }
  
  // Build simple select or mixed query
  const hasAggregations = columns.some(col => col.aggregation && col.aggregation !== 'none');
  
  if (!hasAggregations) {
    // Simple select - just list the fields
    return columns.map(col => col.field).join(',');
  }
  
  // Mixed query with some aggregations
  return columns.map(col => {
    if (col.aggregation && col.aggregation !== 'none') {
      const alias = col.alias || `${col.aggregation}_${col.field}`;
      return `${col.field}.${col.aggregation}().as(${alias})`;
    }
    return col.field;
  }).join(',');
}

async function executeReport(supabaseClient: any, report: any, gymId: string) {
  const { data_sources, columns, filters, grouping, sorting } = report;

  console.log('Executing report:', { 
    name: report.name, 
    data_sources, 
    columns, 
    grouping,
    filters,
    sorting 
  });

  // Build proper select string with aggregations
  const selectString = buildSelectString(columns, grouping);
  console.log('Built select string:', selectString);

  // Start with proper select
  let query = supabaseClient.from(data_sources[0]).select(selectString);

  // Add gym_id filter for security
  query = query.eq("gym_id", gymId);

  // Apply filters
  if (filters && filters.length > 0) {
    for (const filter of filters) {
      const field = filter.field;
      const operator = filter.operator;
      const value = filter.value;

      switch (operator) {
        case "equals":
          query = query.eq(field, value);
          break;
        case "not_equals":
          query = query.neq(field, value);
          break;
        case "greater_than":
          query = query.gt(field, value);
          break;
        case "less_than":
          query = query.lt(field, value);
          break;
        case "like":
          query = query.ilike(field, `%${value}%`);
          break;
        case "is_null":
          query = query.is(field, null);
          break;
        case "is_not_null":
          query = query.not(field, "is", null);
          break;
      }
    }
  }

  // Apply sorting
  if (sorting && sorting.length > 0) {
    for (const sort of sorting) {
      query = query.order(sort.field, { ascending: sort.direction === "asc" });
    }
  }

  // Execute query
  console.log('Executing query...');
  const { data, error } = await query;

  if (error) {
    console.error('Query execution error:', error);
    throw new Error(`Query execution failed: ${error.message}`);
  }

  console.log('Query executed successfully, rows:', data?.length || 0);

  // Data is already aggregated by Supabase, just format it
  const processedData = processResults(data, columns, grouping);

  return {
    data: processedData,
    columns: columns,
    report_info: {
      name: report.name,
      description: report.description,
      executed_at: new Date().toISOString(),
      row_count: processedData.length,
    },
  };
}

function processResults(data: any[], columns: any[], grouping: any) {
  if (!data || data.length === 0) return [];

  // Data is already aggregated by Supabase/PostgREST
  // Just map to expected format if needed
  return data.map((row) => {
    const processedRow: any = {};
    
    if (grouping) {
      // For grouped data, the fields are already properly named
      return row;
    }
    
    // For non-grouped data, map columns to aliases if specified
    for (const col of columns) {
      const key = col.alias || col.field;
      const value = row[col.field];
      processedRow[key] = value;
    }
    
    return processedRow;
  });
}
