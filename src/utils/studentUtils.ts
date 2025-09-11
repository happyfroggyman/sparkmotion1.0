import { supabase } from '@/integrations/supabase/client';
import { withTimeout, getCache, setCache } from './queryHelpers';

export const getTotalStudentsWithTrend = async (gymId: string) => {
  console.log('[StudentUtils] getTotalStudentsWithTrend called with gymId:', gymId);
  
  if (!gymId) {
    console.error('[StudentUtils] No gymId provided');
    throw new Error('No gym ID provided');
  }

  const cacheKey = `students_trend_${gymId}`;
  
  // Try cache first
  const cached = getCache(cacheKey);
  if (cached) {
    console.log('[StudentUtils] Using cached data');
    return cached;
  }

  const now = new Date();
  const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

  try {
    // Get all current active students
    console.log('[StudentUtils] Querying students for gym:', gymId);
    const totalStudentsPromise = supabase
      .from('students')
      .select('*', { count: 'estimated', head: true })
      .eq('gym_id', gymId);

    const currentMonthPromise = supabase
      .from('students')
      .select('*', { count: 'estimated', head: true })
      .eq('gym_id', gymId)
      .gte('created_at', currentMonthStart.toISOString());

    const lastMonthPromise = supabase
      .from('students')
      .select('*', { count: 'estimated', head: true })
      .eq('gym_id', gymId)
      .gte('created_at', lastMonthStart.toISOString())
      .lte('created_at', lastMonthEnd.toISOString());

    const results = await withTimeout(Promise.all([
      totalStudentsPromise,
      currentMonthPromise,
      lastMonthPromise
    ]), 8000) as any[];
    
    const [
      { count: totalStudents, error: totalError },
      { count: currentMonthEnrollments, error: currentError },
      { count: lastMonthEnrollments, error: lastError }
    ] = results;
    
    console.log('[StudentUtils] Query results:', { totalStudents, currentMonthEnrollments, lastMonthEnrollments });
    
    if (totalError || currentError || lastError) {
      console.error('[StudentUtils] Query errors:', { totalError, currentError, lastError });
      throw totalError || currentError || lastError;
    }

  // Calculate trend based on new enrollments
  let trendValue = '0';
  let isPositive = true;

  if (lastMonthEnrollments && lastMonthEnrollments > 0) {
    const percentChange = ((currentMonthEnrollments || 0) - lastMonthEnrollments) / lastMonthEnrollments * 100;
    trendValue = percentChange.toFixed(1);
    isPositive = percentChange >= 0;
  } else if (currentMonthEnrollments && currentMonthEnrollments > 0) {
    trendValue = '100';
    isPositive = true;
  }

    const result = {
      value: totalStudents || 0,
      trend: { 
        value: `${isPositive ? '+' : ''}${trendValue}%`, 
        isPositive 
      },
    };
    
    console.log('[StudentUtils] Final result:', result);
    setCache(cacheKey, result);
    return result;
  } catch (error) {
    console.error('[StudentUtils] Query failed:', error);
    
    // Return fallback values on timeout/error
    const fallback = {
      value: 0,
      trend: { value: '+0%', isPositive: true }
    };
    
    console.log('[StudentUtils] Using fallback:', fallback);
    return fallback;
  }
};