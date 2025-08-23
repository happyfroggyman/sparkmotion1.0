import { supabase } from '@/integrations/supabase/client';

export const getTotalStudentsWithTrend = async (gymId: string) => {
  console.log('[StudentUtils] getTotalStudentsWithTrend called with gymId:', gymId);
  
  if (!gymId) {
    console.error('[StudentUtils] No gymId provided');
    throw new Error('No gym ID provided');
  }

  const now = new Date();
  const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

  // Get all current active students
  console.log('[StudentUtils] Querying students for gym:', gymId);
  const { count: totalStudents, error: totalError } = await supabase
    .from('students')
    .select('*', { count: 'exact', head: true })
    .eq('gym_id', gymId);
  
  console.log('[StudentUtils] Total students query result:', { totalStudents, totalError });
  
  if (totalError) {
    console.error('[StudentUtils] Error fetching total students:', totalError);
    throw totalError;
  }

  // Get students enrolled in current month
  const { count: currentMonthEnrollments, error: currentError } = await supabase
    .from('students')
    .select('*', { count: 'exact', head: true })
    .eq('gym_id', gymId)
    .gte('created_at', currentMonthStart.toISOString());
  
  if (currentError) throw currentError;

  // Get students enrolled in previous month
  const { count: lastMonthEnrollments, error: lastError } = await supabase
    .from('students')
    .select('*', { count: 'exact', head: true })
    .eq('gym_id', gymId)
    .gte('created_at', lastMonthStart.toISOString())
    .lte('created_at', lastMonthEnd.toISOString());
  
  if (lastError) throw lastError;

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
  return result;
};