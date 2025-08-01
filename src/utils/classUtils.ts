import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';

export const getClassesThisWeekWithTrend = async (gymId: string) => {
  const now = new Date();
  
  // Calculate current week (Sunday to Saturday)
  const currentWeekStart = new Date(now);
  currentWeekStart.setDate(now.getDate() - now.getDay());
  currentWeekStart.setHours(0, 0, 0, 0);
  
  const currentWeekEnd = new Date(currentWeekStart);
  currentWeekEnd.setDate(currentWeekStart.getDate() + 6);
  currentWeekEnd.setHours(23, 59, 59, 999);
  
  // Calculate previous week
  const previousWeekStart = new Date(currentWeekStart);
  previousWeekStart.setDate(currentWeekStart.getDate() - 7);
  
  const previousWeekEnd = new Date(currentWeekEnd);
  previousWeekEnd.setDate(currentWeekEnd.getDate() - 7);

  // Get current week class count
  const { count: currentCount, error: currentError } = await supabase
    .from('classes')
    .select('*', { count: 'exact', head: true })
    .eq('gym_id', gymId)
    .gte('date', currentWeekStart.toISOString().split('T')[0])
    .lte('date', currentWeekEnd.toISOString().split('T')[0]);
  
  if (currentError) throw currentError;

  // Get previous week class count
  const { count: previousCount, error: previousError } = await supabase
    .from('classes')
    .select('*', { count: 'exact', head: true })
    .eq('gym_id', gymId)
    .gte('date', previousWeekStart.toISOString().split('T')[0])
    .lte('date', previousWeekEnd.toISOString().split('T')[0]);
  
  if (previousError) throw previousError;

  // Calculate trend (difference between current and previous week)
  const trendValue = (currentCount || 0) - (previousCount || 0);
  const isPositive = trendValue >= 0;

  return {
    value: currentCount || 0,
    trend: { 
      value: `${isPositive ? '+' : ''}${trendValue}`, 
      isPositive 
    },
  };
};

export const formatClassDisplay = (cls: any) => {
  const day = cls.day_of_week || 'No day';
  
  let timeDisplay = 'No time';
  if (cls.start_time && cls.end_time) {
    try {
      const start = format(new Date(`2000-01-01T${cls.start_time}`), 'h:mm a');
      const end = format(new Date(`2000-01-01T${cls.end_time}`), 'h:mm a');
      timeDisplay = `${start} - ${end}`;
    } catch (error) {
      console.warn('Error formatting time:', error);
      timeDisplay = `${cls.start_time} - ${cls.end_time}`;
    }
  }
  
  return `${cls.name} (${day}, ${timeDisplay})`;
};