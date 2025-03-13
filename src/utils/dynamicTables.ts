
import { supabase } from "@/integrations/supabase/client";

/**
 * Gets the student table name for a specific profile
 */
export async function getStudentTableName(profileId: string): Promise<string | null> {
  try {
    const { data, error } = await supabase
      .from('profile_student_tables')
      .select('table_name')
      .eq('profile_id', profileId)
      .single();
    
    if (error) {
      console.error('Error fetching student table name:', error);
      return null;
    }
    
    return data?.table_name || null;
  } catch (error) {
    console.error('Error fetching student table name:', error);
    return null;
  }
}

/**
 * Creates a Supabase query builder for a dynamic table
 */
export function dynamicTable(tableName: string) {
  return supabase.from(tableName);
}
