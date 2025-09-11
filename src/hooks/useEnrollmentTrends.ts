import { useState, useEffect } from 'react';
import { supabase } from "@/integrations/supabase/client";
import { getCache, setCache } from '@/utils/queryHelpers';

export interface EnrollmentTrend {
  month: string;
  newStudents: number;
  renewals: number;
}

type EnrollmentData = {
  student_id: string;
  start_date: string;
  end_date: string | null;
};

export function useEnrollmentTrends(gymId: string | undefined) {
  const [data, setData] = useState<EnrollmentTrend[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!gymId) return;

    const cacheKey = `enrollment_trends_${gymId}`;
    
    // Try cache first
    const cached = getCache(cacheKey);
    if (cached) {
      setData(cached);
      setLoading(false);
    }

    const fetchTrends = async () => {
      if (!cached) {
        setLoading(true);
      }
      setError(null);

      try {
        // Fetch enrollments for the last 6 months with timeout
        const startDate = new Date('2024-11-01');
        const endDate = new Date('2025-04-20');

        const timeoutPromise = new Promise<never>((_, reject) => 
          setTimeout(() => reject(new Error('Query timeout')), 3000)
        );

        const enrollmentsResult = await Promise.race([
          supabase
            .from('enrollments')
            .select('student_id, start_date, end_date')
            .eq('gym_id', gymId)
            .gte('start_date', startDate.toISOString())
            .lte('start_date', endDate.toISOString()),
          timeoutPromise
        ]) as any;

        if (enrollmentsResult?.error) throw enrollmentsResult.error;

        const allEnrollments: EnrollmentData[] = enrollmentsResult?.data || [];

        // Group enrollments by student
        const enrollmentsByStudent = allEnrollments.reduce((acc, enrollment) => {
          if (!acc[enrollment.student_id]) {
            acc[enrollment.student_id] = [];
          }
          acc[enrollment.student_id].push(enrollment);
          return acc;
        }, {} as Record<string, EnrollmentData[]>);

        // Initialize trends data
        const trends: EnrollmentTrend[] = [];
        for (let i = 0; i < 6; i++) {
          const monthDate = new Date(2025, 3 - i, 1);
          const monthName = monthDate.toLocaleString('default', { month: 'short' });
          trends.push({ month: monthName, newStudents: 0, renewals: 0 });
        }
        trends.reverse();

        // Calculate new students and renewals for each month
        for (let i = 0; i < trends.length; i++) {
          const monthStart = new Date(2024, 10 + i, 1);
          const monthEnd = new Date(2024, 10 + i + 1, 0);

          // Get active students for the month
          const activeInMonth = new Set<string>();
          for (const [studentId, enrollments] of Object.entries(enrollmentsByStudent)) {
            const isActive = enrollments.some(enrollment => {
              const startDate = new Date(enrollment.start_date);
              const endDate = enrollment.end_date ? new Date(enrollment.end_date) : null;
              return startDate <= monthEnd && (endDate === null || endDate >= monthStart);
            });
            if (isActive) activeInMonth.add(studentId);
          }

          // Count new students
          for (const [studentId, enrollments] of Object.entries(enrollmentsByStudent)) {
            const firstEnrollment = enrollments.reduce((earliest, current) => {
              const currentStart = new Date(current.start_date);
              const earliestStart = earliest ? new Date(earliest.start_date) : null;
              return !earliestStart || currentStart < earliestStart ? current : earliest;
            }, null as EnrollmentData | null);

            if (firstEnrollment) {
              const firstStartDate = new Date(firstEnrollment.start_date);
              if (firstStartDate >= monthStart && firstStartDate <= monthEnd) {
                trends[i].newStudents++;
              }
            }
          }

          // Calculate renewals
          if (i > 0) {
            const previousMonthStart = new Date(2024, 10 + i - 1, 1);
            const previousMonthEnd = new Date(2024, 10 + i, 0);

            const activeInPreviousMonth = new Set<string>();
            for (const [studentId, enrollments] of Object.entries(enrollmentsByStudent)) {
              const isActive = enrollments.some(enrollment => {
                const startDate = new Date(enrollment.start_date);
                const endDate = enrollment.end_date ? new Date(enrollment.end_date) : null;
                return startDate <= previousMonthEnd && (endDate === null || endDate >= previousMonthStart);
              });
              if (isActive) activeInPreviousMonth.add(studentId);
            }

            trends[i].renewals = [...activeInMonth].filter(studentId => 
              activeInPreviousMonth.has(studentId)
            ).length;
          }
        }

        setCache(cacheKey, trends);
        setData(trends);
        setError(null);
      } catch (err: any) {
        console.error('Error fetching enrollment trends:', err);
        
        // Use cached data if available, otherwise empty array
        if (cached) {
          setData(cached);
        } else {
          setData([]);
        }
        setError(null); // Don't show error if cached data available
      } finally {
        setLoading(false);
      }
    };

    fetchTrends();
  }, [gymId]);

  return { data, loading, error };
}