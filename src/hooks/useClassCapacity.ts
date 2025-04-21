
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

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
    const calculateCapacity = async () => {
      if (!gymId) {
        setData(prev => ({ ...prev, loading: false, error: 'No gym ID provided' }));
        return;
      }

      try {
        // Get all classes for the gym
        const { data: classes, error: classesError } = await supabase
          .from('classes')
          .select('id, max_students')
          .eq('gym_id', gymId);

        if (classesError) throw classesError;

        // Define date ranges
        const currentMonthStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
        const previousMonthStart = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
        const previousMonthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth(), 0);

        // Calculate current month capacity
        let currentMonthTotalRate = 0;
        let currentMonthClassCount = 0;

        for (const classItem of classes) {
          if (!classItem.max_students || classItem.max_students <= 0) continue;

          const { count, error: enrollmentError } = await supabase
            .from('enrollments')
            .select('*', { count: 'exact', head: true })
            .eq('class_id', classItem.id)
            .lte('start_date', currentDate.toISOString())
            .or(`end_date.is.null,end_date.gte.${currentMonthStart.toISOString()}`);

          if (enrollmentError) throw enrollmentError;

          const fillRate = (count || 0) / classItem.max_students;
          currentMonthTotalRate += fillRate;
          currentMonthClassCount++;
        }

        // Calculate previous month capacity
        let previousMonthTotalRate = 0;
        let previousMonthClassCount = 0;

        for (const classItem of classes) {
          if (!classItem.max_students || classItem.max_students <= 0) continue;

          const { count, error: enrollmentError } = await supabase
            .from('enrollments')
            .select('*', { count: 'exact', head: true })
            .eq('class_id', classItem.id)
            .lte('start_date', previousMonthEnd.toISOString())
            .or(`end_date.is.null,end_date.gte.${previousMonthStart.toISOString()}`);

          if (enrollmentError) throw enrollmentError;

          const fillRate = (count || 0) / classItem.max_students;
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

        setData({
          capacity: currentCapacity,
          percentageChange,
          loading: false,
          error: null
        });

      } catch (err: any) {
        console.error('Error calculating class capacity:', err);
        setData({
          capacity: null,
          percentageChange: null,
          loading: false,
          error: err.message || 'Failed to calculate class capacity'
        });
      }
    };

    calculateCapacity();
  }, [gymId, currentDate]);

  return data;
}
