
import { supabase } from "@/integrations/supabase/client";

/**
 * Gets the student table name for a specific profile
 */
export async function getStudentTableName(profileId: string): Promise<string | null> {
  try {
    console.log('Fetching student table name for profile:', profileId);
    
    const { data, error } = await supabase
      .from('profile_student_tables')
      .select('table_name')
      .eq('profile_id', profileId)
      .single();
    
    if (error) {
      console.error('Error fetching student table name:', error);
      return null;
    }
    
    console.log('Retrieved table name:', data?.table_name);
    return data?.table_name || null;
  } catch (error) {
    console.error('Error fetching student table name:', error);
    return null;
  }
}

/**
 * Creates a Supabase query builder for a dynamic table
 * We use any type here to bypass TypeScript's static table checking
 * since we're working with dynamic table names
 */
export function dynamicTable(tableName: string) {
  console.log('Using dynamic table:', tableName);
  // Force type assertion with 'any' to bypass TypeScript's static type checking
  // This is necessary because we're working with dynamic table names
  return supabase.from(tableName as any);
}
