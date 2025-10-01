import { supabase } from '@/integrations/supabase/client';
import { withTimeout, getCache, setCache } from './queryHelpers';

export const getNewEnrollmentsWithTrend = async (gymId: string) => {
  try {
    // Check cache first
    const cached = getCache(`new_enrollments_${gymId}`);
    if (cached) {
      console.debug('[EnrollmentUtils] Using cached data');
      return cached;
    }

    console.debug('[EnrollmentUtils] Fetching fresh data for gymId:', gymId);
    
    const now = new Date();
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(now.getDate() - 30);
    const sixtyDaysAgo = new Date(now);
    sixtyDaysAgo.setDate(now.getDate() - 60);

    // Current 30 days enrollments with timeout
    const { count: currentCount, error: currentError } = await withTimeout(
      supabase
        .from('enrollments')
        .select('*', { count: 'estimated', head: true })
        .eq('gym_id', gymId)
        .gte('created_at', thirtyDaysAgo.toISOString()),
      8000
    ) as any;
    
    if (currentError) throw currentError;

    // Previous 30 days enrollments with timeout  
    const { count: lastCount, error: lastError } = await withTimeout(
      supabase
        .from('enrollments')
        .select('*', { count: 'estimated', head: true })
        .eq('gym_id', gymId)
        .gte('created_at', sixtyDaysAgo.toISOString())
        .lt('created_at', thirtyDaysAgo.toISOString()),
      8000
    ) as any;
    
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

    const result = {
      value: currentCount || 0,
      trend: { 
        value: `${isPositive ? '+' : ''}${trendValue}`, 
        isPositive 
      },
    };

    // Cache the result
    setCache(`new_enrollments_${gymId}`, result);
    return result;
  } catch (error) {
    console.error('[EnrollmentUtils] Error:', error);
    
    // Try to return cached data as fallback
    const cached = getCache(`new_enrollments_${gymId}`);
    if (cached) {
      console.debug('[EnrollmentUtils] Using cached data as fallback');
      return cached;
    }

    // Final fallback
    return {
      value: 0,
      trend: { value: 'Unable to load', isPositive: false },
    };
  }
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

// Get available event instances for student registration
export const getAvailableEventInstances = async (gymId: string) => {
  // Get current date to filter future events
  const today = new Date().toISOString().split('T')[0];
  
  const { data, error } = await supabase
    .from('event_instances')
    .select(`
      id,
      date,
      start_time,
      end_time,
      event_id,
      events!inner (
        id,
        name,
        type,
        location,
        gym_id
      )
    `)
    .eq('events.gym_id', gymId)
    .gte('date', today)
    .order('date', { ascending: true });
    
  if (error) throw error;
  return data;
};

export const registerStudentForEventInstance = async (registrationData: {
  student_id: string;
  event_instance_id: string;
  registration_date: string;
}) => {
  const { data, error } = await supabase
    .from('event_registrations')
    .insert(registrationData)
    .select();
  if (error) throw error;
  return data;
};