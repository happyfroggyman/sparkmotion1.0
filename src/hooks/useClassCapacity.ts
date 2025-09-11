import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { getCache, setCache } from '@/utils/queryHelpers';

interface ClassCapacityData {
  capacity: number | null;
  percentageChange: number | null;
  loading: boolean;
  error: string | null;
}

export function useClassCapacity(gymId: string | undefined, currentDate: Date) {
  const [data, setData] = useState<ClassCapacityData>({
    capacity: null,
    percentageChange: null,
    loading: true,
    error: null
  });

  useEffect(() => {
    if (!gymId || !currentDate) return;

    const cacheKey = `class_capacity_${gymId}_${currentDate.toISOString().split('T')[0]}`;
    
    // Try cache first
    const cached = getCache(cacheKey);
    if (cached) {
      setData({ ...cached, loading: false, error: null });
    }

    const calculateCapacity = async () => {
      if (!cached) {
        setData(prev => ({ ...prev, loading: true }));
      }

      try {
        // Get all classes for the gym
        const timeoutPromise = new Promise<never>((_, reject) => 
          setTimeout(() => reject(new Error('Query timeout')), 3000)
        );

        const classesResult = await Promise.race([
          supabase
            .from('classes')
            .select('id, max_students')
            .eq('gym_id', gymId),
          timeoutPromise
        ]) as any;

        if (classesResult?.error) throw classesResult.error;
        const classes = classesResult?.data || [];

        // Define date ranges
        const currentMonthStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
        const previousMonthStart = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
        const previousMonthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth(), 0);

        // Calculate current month capacity
        let currentMonthTotalRate = 0;
        let currentMonthClassCount = 0;

        for (const classItem of classes) {
          if (!classItem.max_students || classItem.max_students <= 0) continue;

          const enrollmentTimeoutPromise = new Promise<never>((_, reject) => 
            setTimeout(() => reject(new Error('Enrollment query timeout')), 1500)
          );

          const enrollmentResult = await Promise.race([
            supabase
              .from('enrollments')
              .select('*', { count: 'estimated', head: true })
              .eq('class_id', classItem.id)
              .lte('start_date', currentDate.toISOString())
              .or(`end_date.is.null,end_date.gte.${currentMonthStart.toISOString()}`),
            enrollmentTimeoutPromise
          ]) as any;

          if (enrollmentResult?.error) throw enrollmentResult.error;

          const fillRate = (enrollmentResult?.count || 0) / classItem.max_students;
          currentMonthTotalRate += fillRate;
          currentMonthClassCount++;
        }

        // Calculate previous month capacity
        let previousMonthTotalRate = 0;
        let previousMonthClassCount = 0;

        for (const classItem of classes) {
          if (!classItem.max_students || classItem.max_students <= 0) continue;

          const enrollmentTimeoutPromise = new Promise<never>((_, reject) => 
            setTimeout(() => reject(new Error('Enrollment query timeout')), 1500)
          );

          const enrollmentResult = await Promise.race([
            supabase
              .from('enrollments')
              .select('*', { count: 'estimated', head: true })
              .eq('class_id', classItem.id)
              .lte('start_date', previousMonthEnd.toISOString())
              .or(`end_date.is.null,end_date.gte.${previousMonthStart.toISOString()}`),
            enrollmentTimeoutPromise
          ]) as any;

          if (enrollmentResult?.error) throw enrollmentResult.error;

          const fillRate = (enrollmentResult?.count || 0) / classItem.max_students;
          previousMonthTotalRate += fillRate;
          previousMonthClassCount++;
        }

        // Calculate final values
        const currentCapacity = currentMonthClassCount > 0 
          ? (currentMonthTotalRate / currentMonthClassCount) * 100 
          : 0;

        const previousCapacity = previousMonthClassCount > 0 
          ? (previousMonthTotalRate / previousMonthClassCount) * 100 
          : 0;

        const percentageChange = previousCapacity > 0 
          ? currentCapacity - previousCapacity
          : null;

        const result = {
          capacity: currentCapacity,
          percentageChange
        };

        setCache(cacheKey, result);
        setData({
          ...result,
          loading: false,
          error: null
        });

      } catch (err: any) {
        console.error('Error calculating class capacity:', err);
        
        // Use cached data if available, otherwise fallback
        if (cached) {
          setData({ ...cached, loading: false, error: null });
        } else {
          setData({
            capacity: 0,
            percentageChange: 0,
            loading: false,
            error: null
          });
        }
      }
    };

    calculateCapacity();
  }, [gymId, currentDate]);

  return data;
}