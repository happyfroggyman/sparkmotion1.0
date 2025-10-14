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

async function executeReport(supabaseClient: any, report: any, gymId: string) {
  const { data_sources, columns, filters, grouping, sorting } = report;

  // Fetch settings to get result limit
  const { data: settings } = await supabaseClient
    .from("report_builder_settings")
    .select("default_result_limit")
    .eq("gym_id", gymId)
    .maybeSingle();

  const resultLimit = settings?.default_result_limit || 1000;

  // Determine if sorting must be done client-side (e.g., on aggregated/aliased fields)
  const hasAggregations = Array.isArray(columns) && columns.some((c: any) => c.aggregation && c.aggregation !== 'none');
  const sortingOnAlias = Array.isArray(sorting) && sorting.some((s: any) => !columns?.some((c: any) => c.field === s.field));
  const needsClientSorting = Boolean(grouping) || hasAggregations || sortingOnAlias;

  // Start with the primary data source
  let query = supabaseClient.from(data_sources[0]).select("*");

  // Add gym_id filter for security
  query = query.eq("gym_id", gymId);

  // Apply result limit
  query = query.limit(resultLimit);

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

  // Apply server-side sorting ONLY when it's on real DB columns and no aggregations/grouping
  if (!needsClientSorting && sorting && sorting.length > 0) {
    for (const sort of sorting) {
      query = query.order(sort.field, { ascending: sort.direction === "asc" });
    }
  }

  // Execute query
  const { data, error } = await query;

  if (error) {
    throw new Error(`Query execution failed: ${error.message}`);
  }

  // Process results based on columns and aggregations
  let processedData = processResults(data, columns, grouping);

  // Apply client-side sorting if needed (e.g., on aliases/aggregated fields)
  if (needsClientSorting && sorting && sorting.length > 0) {
    // Apply sorts in sequence (stable enough for our simple use case)
    for (const sort of sorting) {
      const ascending = sort.direction === 'asc';
      processedData = [...processedData].sort((a: any, b: any) => {
        const av = a[sort.field];
        const bv = b[sort.field];
        if (av == null && bv == null) return 0;
        if (av == null) return ascending ? -1 : 1;
        if (bv == null) return ascending ? 1 : -1;
        if (typeof av === 'number' && typeof bv === 'number') {
          return ascending ? av - bv : bv - av;
        }
        const as = String(av);
        const bs = String(bv);
        return ascending ? as.localeCompare(bs) : bs.localeCompare(as);
      });
    }
  }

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

  // If no grouping, just return the data with selected columns
  if (!grouping) {
    return data.map((row) => {
      const processedRow: any = {};
      for (const col of columns) {
        const key = col.alias || col.field;
        processedRow[key] = row[col.field];
      }
      return processedRow;
    });
  }

  // Apply grouping and aggregations
  const grouped = new Map();
  
  for (const row of data) {
    const groupKey = row[grouping.field];
    
    if (!grouped.has(groupKey)) {
      grouped.set(groupKey, {
        [grouping.field]: groupKey,
        _rows: [],
      });
    }
    
    grouped.get(groupKey)._rows.push(row);
  }

  // Apply aggregations
  const result = [];
  for (const [key, group] of grouped.entries()) {
    const aggregated: any = { [grouping.field]: key };
    
    for (const agg of grouping.aggregations) {
      const values = group._rows.map((r: any) => r[agg.field]);
      const aggKey = agg.alias || `${agg.aggregation}_${agg.field}`;
      
      switch (agg.aggregation) {
        case "sum":
          aggregated[aggKey] = values.reduce((a: number, b: number) => a + (b || 0), 0);
          break;
        case "avg":
          aggregated[aggKey] = values.reduce((a: number, b: number) => a + (b || 0), 0) / values.length;
          break;
        case "count":
          aggregated[aggKey] = values.length;
          break;
        case "min":
          aggregated[aggKey] = Math.min(...values.filter((v: any) => v != null));
          break;
        case "max":
          aggregated[aggKey] = Math.max(...values.filter((v: any) => v != null));
          break;
      }
    }
    
    result.push(aggregated);
  }

  return result;
}
