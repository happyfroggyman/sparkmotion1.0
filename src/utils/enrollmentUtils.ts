import { supabase } from '@/integrations/supabase/client';

export const getNewEnrollmentsWithTrend = async (gymId: string) => {
  const now = new Date();
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(now.getDate() - 30);
  const sixtyDaysAgo = new Date(now);
  sixtyDaysAgo.setDate(now.getDate() - 60);

  // Current 30 days enrollments
  const { count: currentCount, error: currentError } = await supabase
    .from('enrollments')
    .select('*', { count: 'exact', head: true })
    .eq('gym_id', gymId)
    .gte('created_at', thirtyDaysAgo.toISOString());
  
  if (currentError) throw currentError;

  // Previous 30 days enrollments (30-60 days ago)
  const { count: lastCount, error: lastError } = await supabase
    .from('enrollments')
    .select('*', { count: 'exact', head: true })
    .eq('gym_id', gymId)
    .gte('created_at', sixtyDaysAgo.toISOString())
    .lt('created_at', thirtyDaysAgo.toISOString());
  
  if (lastError) throw lastError;

  // Calculate trend
  let trendValue = '0';
  let isPositive = true;

  if (lastCount && lastCount > 0) {
    const difference = (currentCount || 0) - lastCount;
    trendValue = difference.toString();
    isPositive = difference >= 0;
  } else if (currentCount && currentCount > 0) {
    trendValue = currentCount.toString();
    isPositive = true;
  }

  return {
    value: currentCount || 0,
    trend: { 
      value: `${isPositive ? '+' : ''}${trendValue}`, 
      isPositive 
    },
  };
};