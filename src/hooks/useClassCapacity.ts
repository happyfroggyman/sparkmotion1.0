import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { getCache, setCache, withTimeout } from '@/utils/queryHelpers';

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
        // Create timeout promise
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error('Class capacity query timeout')), 15000);
        });

        // Fetch classes (id, max_students) for the gym
        const classesQuery = supabase
          .from('classes')
          .select('id, max_students')
          .eq('gym_id', gymId);

        const { data: classes, error: classesError } = await Promise.race([
          classesQuery.then(result => result as any),
          timeoutPromise
        ]);
        if (classesError) throw classesError;

        // Define date ranges
        const currentMonthStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
        const previousMonthStart = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
        const previousMonthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth(), 0);

        const currentMonthStartISO = currentMonthStart.toISOString();
        const previousMonthStartISO = previousMonthStart.toISOString();
        const previousMonthEndISO = previousMonthEnd.toISOString();

        // Fetch active enrollments for current month (only class_id) in one query
        const currentEnrollmentsQuery = supabase
          .from('enrollments')
          .select('class_id')
          .eq('gym_id', gymId)
          .lte('start_date', currentDate.toISOString())
          .or(`end_date.is.null,end_date.gte.${currentMonthStartISO}`);

        const { data: currentEnrollments, error: currErr } = await Promise.race([
          currentEnrollmentsQuery.then(result => result as any),
          timeoutPromise
        ]);
        if (currErr) throw currErr;

        // Fetch active enrollments for previous month (only class_id) in one query
        const prevEnrollmentsQuery = supabase
          .from('enrollments')
          .select('class_id')
          .eq('gym_id', gymId)
          .lte('start_date', previousMonthEndISO)
          .or(`end_date.is.null,end_date.gte.${previousMonthStartISO}`);

        const { data: prevEnrollments, error: prevErr } = await Promise.race([
          prevEnrollmentsQuery.then(result => result as any),
          timeoutPromise
        ]);
        if (prevErr) throw prevErr;

        // Helper to compute average capacity
        const computeAverageCapacity = (enrollRows: any[]) => {
          if (!classes || classes.length === 0) return 0;
          const counts = new Map<string, number>();
          for (const row of enrollRows || []) {
            if (!row.class_id) continue;
            counts.set(row.class_id, (counts.get(row.class_id) || 0) + 1);
          }

          let totalRate = 0;
          let classCount = 0;
          for (const cls of classes) {
            const max = cls.max_students || 0;
            if (max <= 0) continue;
            const filled = counts.get(cls.id) || 0;
            totalRate += filled / max;
            classCount++;
          }
          return classCount > 0 ? (totalRate / classCount) * 100 : 0;
        };

        const currentCapacity = computeAverageCapacity(currentEnrollments || []);
        const previousCapacity = computeAverageCapacity(prevEnrollments || []);
        const percentageChange = previousCapacity > 0 ? currentCapacity - previousCapacity : null;

        const result = { capacity: currentCapacity, percentageChange };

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