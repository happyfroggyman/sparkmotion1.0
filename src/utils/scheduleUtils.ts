import { supabase } from '@/integrations/supabase/client';
import { startOfWeek, endOfWeek, format, addWeeks, parseISO } from 'date-fns';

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

export interface StaffScheduleItem {
  id: string;
  class_id: string | null;
  staff_id: string;
  gym_id: string;
  date: string;
  start_time: string;
  end_time: string;
  day_of_week: number;
  class_name?: string;
  max_students?: number;
  enrolled_students?: number;
  class_type_id?: string;
}

export interface WeeklySchedule {
  weekStart: Date;
  weekEnd: Date;
  weekLabel: string;
  scheduleItems: StaffScheduleItem[];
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

export const getStaffWeeklySchedule = async (
  staffId: string, 
  weekOffset: number = 0
): Promise<WeeklySchedule> => {
  const today = new Date();
  const targetWeek = addWeeks(today, weekOffset);
  const weekStart = startOfWeek(targetWeek, { weekStartsOn: 1 }); // Monday start
  const weekEnd = endOfWeek(targetWeek, { weekStartsOn: 1 }); // Sunday end
  
  // Get week label
  const weekLabel = weekOffset === 0 ? 'This Week' : 
                   weekOffset === 1 ? 'Next Week' :
                   `Week of ${format(weekStart, 'MMM d')}`;

  const { data, error } = await supabase
    .from('staff_schedules')
    .select(`
      id,
      class_id,
      staff_id,
      gym_id,
      date,
      start_time,
      end_time,
      day_of_week,
      classes (
        name,
        max_students,
        class_type_id
      )
    `)
    .eq('staff_id', staffId)
    .gte('date', format(weekStart, 'yyyy-MM-dd'))
    .lte('date', format(weekEnd, 'yyyy-MM-dd'))
    .order('date', { ascending: true })
    .order('start_time', { ascending: true });
    
  if (error) throw error;
  
  // Process the schedule items and get enrollment counts
  const scheduleItems = await Promise.all(
    (data || []).map(async (item: any) => {
      let enrolled_students = 0;
      
      // Get enrollment count if class_id exists
      if (item.class_id) {
        const { count } = await supabase
          .from('enrollments')
          .select('*', { count: 'exact', head: true })
          .eq('class_id', item.class_id)
          .eq('gym_id', item.gym_id);
        
        enrolled_students = count || 0;
      }
      
      return {
        id: item.id,
        class_id: item.class_id,
        staff_id: item.staff_id,
        gym_id: item.gym_id,
        date: item.date,
        start_time: item.start_time,
        end_time: item.end_time,
        day_of_week: item.day_of_week,
        class_name: item.classes?.name,
        max_students: item.classes?.max_students,
        enrolled_students,
        class_type_id: item.classes?.class_type_id,
      } as StaffScheduleItem;
    })
  );
  
  return {
    weekStart,
    weekEnd,
    weekLabel,
    scheduleItems,
  };
};