import { useState, useEffect } from 'react';
import { supabase } from "@/integrations/supabase/client";
import { withTimeout, getCache, setCache } from '@/utils/queryHelpers';

export interface EnrollmentTrend {
  month: string;
  newStudents: number;
  renewals: number;
}

export function useEnrollmentTrends(gymId: string | undefined) {
  const [data, setData] = useState<EnrollmentTrend[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!gymId) return;
      
      setLoading(true);
      setError(null);
      
      try {
        // Check cache first
        const cached = getCache(`enrollment_trends_${gymId}`);
        if (cached) {
          console.debug('Using cached enrollment trends data');
          setData(cached);
          setLoading(false);
          return;
        }

        console.debug('Fetching fresh enrollment trends data');
        
        // Calculate 6 months ago from current date
        const now = new Date();
        const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1); // 6 months including current
        
        // Generate the last 6 months including current month
        const months = [];
        for (let i = 5; i >= 0; i--) {
          const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
          months.push({
            month: date.toLocaleString('default', { month: 'short', year: '2-digit' }),
            fullDate: date
          });
        }

        // Fetch enrollment data
        const result = await withTimeout(
          supabase
            .from('enrollments')
            .select('created_at, active')
            .eq('gym_id', gymId)
            .gte('created_at', sixMonthsAgo.toISOString())
            .order('created_at', { ascending: true }),
          3000
        );
        
        if (result.error) throw result.error;
        const enrollmentData = result.data;

        // Process data to calculate new students and renewals per month
        const trendsData = months.map(monthInfo => {
          const monthStart = new Date(monthInfo.fullDate.getFullYear(), monthInfo.fullDate.getMonth(), 1);
          const monthEnd = new Date(monthInfo.fullDate.getFullYear(), monthInfo.fullDate.getMonth() + 1, 0);
          
          const monthEnrollments = enrollmentData.filter(enrollment => {
            const enrollmentDate = new Date(enrollment.created_at);
            return enrollmentDate >= monthStart && enrollmentDate <= monthEnd;
          });

          // For simplicity, consider all as new students for now
          // This could be enhanced to differentiate between new and renewals
          const newStudents = monthEnrollments.filter(e => e.active).length;
          const renewals = Math.floor(newStudents * 0.1); // Rough estimate for renewals

          return {
            month: monthInfo.month,
            newStudents,
            renewals
          };
        });

        setCache(`enrollment_trends_${gymId}`, trendsData);
        setData(trendsData);
      } catch (error) {
        console.error('Error fetching enrollment trends:', error);
        
        // Try to use cached data as fallback
        const cached = getCache(`enrollment_trends_${gymId}`);
        if (cached) {
          setData(cached);
        } else {
          setError(error as Error);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [gymId]);

  return { data, loading, error };
}