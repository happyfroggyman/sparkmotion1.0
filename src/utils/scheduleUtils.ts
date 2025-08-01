import { supabase } from '@/integrations/supabase/client';

export interface StaffClass {
  id: string;
  name: string;
  gym_id: string;
  max_students: number;
  start_time: string;
  end_time: string;
  day_of_week: string;
  date: string;
  instructor: string;
  created_at: string;
  is_recurring: boolean;
  class_type_id?: string;
}

export const getStaffSchedule = async (staffId: string): Promise<StaffClass[]> => {
  const { data, error } = await supabase
    .from('classes')
    .select('*')
    .eq('instructor', staffId)
    .order('start_time', { ascending: true });
    
  if (error) throw error;
  return data || [];
};