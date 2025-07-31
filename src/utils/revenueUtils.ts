export const getMonthlyRevenue = async (supabase: any, gymId: string) => {
  const now = new Date();
  const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

  // Current month revenue
  const { data: currentData, error: currentError } = await supabase
    .from('payments')
    .select('amount')
    .eq('gym_id', gymId)
    .gte('created_at', currentMonthStart.toISOString())
    .eq('paid', true);
  
  if (currentError) throw currentError;
  
  const currentRevenue = currentData.reduce((sum: number, payment: any) => sum + (payment.amount || 0), 0);

  // Previous month revenue
  const { data: lastData, error: lastError } = await supabase
    .from('payments')
    .select('amount')
    .eq('gym_id', gymId)
    .gte('created_at', lastMonthStart.toISOString())
    .lte('created_at', lastMonthEnd.toISOString())
    .eq('paid', true);
  
  if (lastError) throw lastError;
  
  const lastRevenue = lastData.reduce((sum: number, payment: any) => sum + (payment.amount || 0), 0);

  // Calculate trend
  const trendValue = lastRevenue > 0 ? ((currentRevenue - lastRevenue) / lastRevenue * 100).toFixed(1) : '0';
  const isPositive = parseFloat(trendValue) >= 0;

  return {
    value: currentRevenue / 100, // Convert from cents to dollars
    trend: { value: `${isPositive ? '+' : ''}${trendValue}%`, isPositive },
  };
};