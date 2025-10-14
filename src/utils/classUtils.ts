import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { withTimeout, getCache, setCache } from './queryHelpers';

// Helper to get day names for a week range
const getDayNamesInWeek = (weekStart: Date): string[] => {
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return dayNames;
};

// Helper to count classes for a week
const countClassesForWeek = async (
  gymId: string,
  weekStart: Date,
  weekEnd: Date
): Promise<number> => {
  // Get all day names (since a full week includes all 7 days)
  const dayNames = getDayNamesInWeek(weekStart);
  
  // Query recurring classes that match any day of the week
  const recurringResult = await withTimeout(
    supabase
      .from('classes')
      .select('*', { count: 'estimated', head: true })
      .eq('gym_id', gymId)
      .eq('is_recurring', true)
      .in('day_of_week', dayNames),
    8000
  ) as any;
  
  if (recurringResult.error) throw recurringResult.error;
  const recurringCount = recurringResult.count || 0;
  
  // Query non-recurring classes within the date range
  const nonRecurringResult = await withTimeout(
    supabase
      .from('classes')
      .select('*', { count: 'estimated', head: true })
      .eq('gym_id', gymId)
      .eq('is_recurring', false)
      .gte('date', weekStart.toISOString().split('T')[0])
      .lte('date', weekEnd.toISOString().split('T')[0]),
    8000
  ) as any;
  
  if (nonRecurringResult.error) throw nonRecurringResult.error;
  const nonRecurringCount = nonRecurringResult.count || 0;
  
  return recurringCount + nonRecurringCount;
};

export const getClassesThisWeekWithTrend = async (gymId: string) => {
  try {
    // Check cache first
    const cached = getCache(`classes_this_week_${gymId}`);
    if (cached) {
      console.debug('[ClassUtils] Using cached data');
      return cached;
    }

    console.debug('[ClassUtils] Fetching fresh data for gymId:', gymId);
    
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

    // Get counts for current and previous weeks
    const [currentCount, previousCount] = await Promise.all([
      countClassesForWeek(gymId, currentWeekStart, currentWeekEnd),
      countClassesForWeek(gymId, previousWeekStart, previousWeekEnd)
    ]);

    // Calculate trend (difference between current and previous week)
    const trendValue = currentCount - previousCount;
    const isPositive = trendValue >= 0;

    const result = {
      value: currentCount,
      trend: { 
        value: `${isPositive ? '+' : ''}${trendValue}`, 
        isPositive 
      },
    };

    // Cache the result
    setCache(`classes_this_week_${gymId}`, result);
    return result;
  } catch (error) {
    console.error('[ClassUtils] Error:', error);
    
    // Try to return cached data as fallback
    const cached = getCache(`classes_this_week_${gymId}`);
    if (cached) {
      console.debug('[ClassUtils] Using cached data as fallback');
      return cached;
    }

    // Final fallback
    return {
      value: 0,
      trend: { value: 'Unable to load', isPositive: false },
    };
  }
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
