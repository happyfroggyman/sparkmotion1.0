import { supabase } from '@/integrations/supabase/client';

export interface DropRateData {
  period: string;
  count: number;
}

export interface EnrollmentRateData {
  period: string;
  count: number;
}

export interface ComparisonData {
  period: string;
  enrollments: number;
  drops: number;
}

export const getDropRates = async (gymId: string, period: 'week' | 'month' | 'year'): Promise<DropRateData[]> => {
  if (!gymId) {
    throw new Error('Gym ID is required');
  }

  let dateFormat: string;
  let periodKey: string;

  switch (period) {
    case 'week':
      dateFormat = 'YYYY-WW';
      periodKey = 'week';
      break;
    case 'month':
      dateFormat = 'YYYY-MM';
      periodKey = 'month';
      break;
    case 'year':
      dateFormat = 'YYYY';
      periodKey = 'year';
      break;
    default:
      throw new Error('Invalid period specified');
  }

  // Direct query since custom RPC function doesn't exist
  const { data, error } = await supabase
    .from('enrollments')
    .select('drop_date')
    .eq('gym_id', gymId)
    .not('drop_date', 'is', null)
    .order('drop_date', { ascending: true });

  if (error) {
    throw error;
  }

  // Process data client-side
  const processedData = processDropRatesClientSide(data || [], period);
  return processedData;
};

export const getEnrollmentRates = async (gymId: string, period: 'week' | 'month' | 'year'): Promise<EnrollmentRateData[]> => {
  if (!gymId) {
    throw new Error('Gym ID is required');
  }

  // Fetch all enrollments (new enrollments based on start_date)
  const { data, error } = await supabase
    .from('enrollments')
    .select('start_date')
    .eq('gym_id', gymId)
    .order('start_date', { ascending: true });

  if (error) {
    throw error;
  }

  // Process data client-side
  const processedData = processEnrollmentRatesClientSide(data || [], period);
  return processedData;
};

export const getComparisonData = async (gymId: string, period: 'week' | 'month' | 'year'): Promise<ComparisonData[]> => {
  try {
    const [enrollmentData, dropData] = await Promise.all([
      getEnrollmentRates(gymId, period),
      getDropRates(gymId, period)
    ]);

    // Create a unified period set
    const allPeriods = new Set([
      ...enrollmentData.map(item => item.period),
      ...dropData.map(item => item.period)
    ]);

    // Create maps for easy lookup
    const enrollmentMap = new Map(enrollmentData.map(item => [item.period, item.count]));
    const dropMap = new Map(dropData.map(item => [item.period, item.count]));

    // Combine data
    const result = Array.from(allPeriods)
      .map(period => ({
        period,
        enrollments: enrollmentMap.get(period) || 0,
        drops: dropMap.get(period) || 0
      }))
      .sort((a, b) => a.period.localeCompare(b.period));

    return result;
  } catch (error) {
    console.error('Error in getComparisonData:', error);
    throw error;
  }
};

// Client-side processing for drop rates
const processDropRatesClientSide = (data: any[], period: 'week' | 'month' | 'year'): DropRateData[] => {
  const grouped: { [key: string]: number } = {};

  data.forEach((enrollment) => {
    if (!enrollment.drop_date) return;

    const date = new Date(enrollment.drop_date);
    let key: string;

    switch (period) {
      case 'week':
        const weekNumber = getWeekNumber(date);
        key = `${date.getFullYear()}-W${weekNumber.toString().padStart(2, '0')}`;
        break;
      case 'month':
        key = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`;
        break;
      case 'year':
        key = date.getFullYear().toString();
        break;
      default:
        return;
    }

    grouped[key] = (grouped[key] || 0) + 1;
  });

  return Object.entries(grouped)
    .map(([period, count]) => ({ period, count }))
    .sort((a, b) => a.period.localeCompare(b.period));
};

// Client-side processing for enrollment rates
const processEnrollmentRatesClientSide = (data: any[], period: 'week' | 'month' | 'year'): EnrollmentRateData[] => {
  const grouped: { [key: string]: number } = {};

  data.forEach((enrollment) => {
    if (!enrollment.start_date) return;

    const date = new Date(enrollment.start_date);
    let key: string;

    switch (period) {
      case 'week':
        const weekNumber = getWeekNumber(date);
        key = `${date.getFullYear()}-W${weekNumber.toString().padStart(2, '0')}`;
        break;
      case 'month':
        key = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`;
        break;
      case 'year':
        key = date.getFullYear().toString();
        break;
      default:
        return;
    }

    grouped[key] = (grouped[key] || 0) + 1;
  });

  return Object.entries(grouped)
    .map(([period, count]) => ({ period, count }))
    .sort((a, b) => a.period.localeCompare(b.period));
};

// Helper function to get week number
const getWeekNumber = (date: Date): number => {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
};