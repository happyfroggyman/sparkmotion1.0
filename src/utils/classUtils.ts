import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { withTimeout, getCache, setCache } from './queryHelpers';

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

    // Get current week class count with timeout
    const currentResult = await withTimeout(
      supabase
        .from('classes')
        .select('*', { count: 'estimated', head: true })
        .eq('gym_id', gymId)
        .gte('date', currentWeekStart.toISOString().split('T')[0])
        .lte('date', currentWeekEnd.toISOString().split('T')[0]),
      3000
    ) as any;
    
    if (currentResult.error) throw currentResult.error;
    const currentCount = currentResult.count;

    // Get previous week class count with timeout
    const previousResult = await withTimeout(
      supabase
        .from('classes')
        .select('*', { count: 'estimated', head: true })
        .eq('gym_id', gymId)
        .gte('date', previousWeekStart.toISOString().split('T')[0])
        .lte('date', previousWeekEnd.toISOString().split('T')[0]),
      3000
    ) as any;
    
    if (previousResult.error) throw previousResult.error;
    const previousCount = previousResult.count;

    // Calculate trend (difference between current and previous week)
    const trendValue = (currentCount || 0) - (previousCount || 0);
    const isPositive = trendValue >= 0;

    const result = {
      value: currentCount || 0,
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