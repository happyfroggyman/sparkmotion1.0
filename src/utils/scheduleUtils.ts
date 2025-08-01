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
  enrolled_students: number;
}

export const getStaffSchedule = async (staffId: string): Promise<StaffClass[]> => {
  const { data, error } = await supabase
    .from('classes')
    .select(`
      id,
      name,
      gym_id,
      max_students,
      start_time,
      end_time,
      day_of_week,
      date,
      instructor,
      created_at,
      is_recurring,
      class_type_id
    `)
    .eq('instructor', staffId)
    .order('start_time', { ascending: true });
    
  if (error) throw error;
  
  // For each class, get the enrollment count
  const classesWithEnrollment = await Promise.all(
    (data || []).map(async (classItem) => {
      const { count } = await supabase
        .from('enrollments')
        .select('*', { count: 'exact', head: true })
        .eq('class_id', classItem.id)
        .eq('gym_id', classItem.gym_id);
      
      return {
        ...classItem,
        enrolled_students: count || 0
      };
    })
  );
  
  return classesWithEnrollment;
};