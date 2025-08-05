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

// New functions for student enrollment and registration
export const getAvailableClasses = async (gymId: string) => {
  const { data, error } = await supabase
    .from('classes')
    .select('*')
    .eq('gym_id', gymId)
    .order('name');
  if (error) throw error;
  return data;
};

export const enrollStudentInClass = async (enrollmentData: {
  student_id: string;
  class_id: string;
  gym_id: string;
  start_date: string;
  end_date?: string;
  active: boolean;
}) => {
  const { data, error } = await supabase
    .from('enrollments')
    .insert(enrollmentData)
    .select();
  if (error) throw error;
  return data;
};

export const getAvailableEvents = async (gymId: string) => {
  const { data, error } = await supabase
    .from('events')
    .select('*')
    .eq('gym_id', gymId)
    .order('name');
  if (error) throw error;
  return data;
};

export const registerStudentForEvent = async (registrationData: {
  student_id: string;
  event_id: string;
  gym_id: string;
  registration_date: string;
  status: string;
}) => {
  const { data, error } = await supabase
    .from('registrations')
    .insert(registrationData)
    .select();
  if (error) throw error;
  return data;
};