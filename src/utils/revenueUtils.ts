import { withTimeout, getCache, setCache } from './queryHelpers';

export const getMonthlyRevenueWithTrend = async (supabase: any, gymId: string) => {
  try {
    // Check cache first
    const cached = getCache(`monthly_revenue_${gymId}`);
    if (cached) {
      console.debug('[RevenueUtils] Using cached data');
      return cached;
    }

    console.debug('[RevenueUtils] Fetching fresh data for gymId:', gymId);
    
    const now = new Date();
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

    // Current month revenue with timeout
    const currentResult = await withTimeout(
      supabase
        .from('payments')
        .select('amount')
        .eq('gym_id', gymId)
        .gte('created_at', currentMonthStart.toISOString())
        .eq('paid', true),
      8000
    ) as any;
    
    if (currentResult.error) throw currentResult.error;
    
    const currentRevenue = currentResult.data.reduce((sum: number, payment: any) => sum + (payment.amount || 0), 0);

    // Previous month revenue with timeout
    const lastResult = await withTimeout(
      supabase
        .from('payments')
        .select('amount')
        .eq('gym_id', gymId)
        .gte('created_at', lastMonthStart.toISOString())
        .lte('created_at', lastMonthEnd.toISOString())
        .eq('paid', true),
      8000
    ) as any;
    
    if (lastResult.error) throw lastResult.error;
    
    const lastRevenue = lastResult.data.reduce((sum: number, payment: any) => sum + (payment.amount || 0), 0);

    // Calculate trend
    const trendValue = lastRevenue > 0 ? ((currentRevenue - lastRevenue) / lastRevenue * 100).toFixed(1) : '0';
    const isPositive = parseFloat(trendValue) >= 0;

    const result = {
      value: currentRevenue / 100, // Convert from cents to dollars
      trend: { value: `${isPositive ? '+' : ''}${trendValue}%`, isPositive },
    };

    // Cache the result
    setCache(`monthly_revenue_${gymId}`, result);
    return result;
  } catch (error) {
    console.error('[RevenueUtils] Error:', error);
    
    // Try to return cached data as fallback
    const cached = getCache(`monthly_revenue_${gymId}`);
    if (cached) {
      console.debug('[RevenueUtils] Using cached data as fallback');
      return cached;
    }

    // Final fallback
    return {
      value: 0,
      trend: { value: 'Unable to load', isPositive: false },
    };
  }
};

// Keep original function for backward compatibility
export const getMonthlyRevenue = async (supabase: any, gymId: string) => {
  return getMonthlyRevenueWithTrend(supabase, gymId);
};
