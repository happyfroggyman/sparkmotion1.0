
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export function useEnrollmentMetrics(gymId: string | undefined) {
  const [totalActiveStudents, setTotalActiveStudents] = useState<number | null>(null);
  const [percentageChange, setPercentageChange] = useState<number | null>(null);
  const [retentionRate, setRetentionRate] = useState<number | null>(null);
  const [retentionRateChange, setRetentionRateChange] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!gymId) {
        setError("No gym ID available");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const currentDate = new Date('2025-04-21');

        // Get active students count
        const { data: activeStudents, error: activeError } = await supabase
          .from('enrollments')
          .select('student_id', { count: 'exact' })
          .eq('gym_id', gymId)
          .lte('start_date', currentDate.toISOString())
          .or('end_date.is.null,end_date.gte.' + currentDate.toISOString());

        if (activeError) throw activeError;

        // Calculate retention rates
        const marchStart = new Date(2025, 2, 1);
        const marchEnd = new Date(2025, 2, 31);
        const febStart = new Date(2025, 1, 1);
        const febEnd = new Date(2025, 1, 28);
        const janStart = new Date(2025, 0, 1);
        const janEnd = new Date(2025, 0, 31);

        // Get Feb active students
        const { data: febStudents, error: febError } = await supabase
          .from('enrollments')
          .select('student_id')
          .eq('gym_id', gymId)
          .lte('start_date', febEnd.toISOString())
          .or('end_date.is.null,end_date.gte.' + febStart.toISOString());

        if (febError) throw febError;

        // Get March active students
        const { data: marchStudents, error: marchError } = await supabase
          .from('enrollments')
          .select('student_id')
          .eq('gym_id', gymId)
          .lte('start_date', marchEnd.toISOString())
          .or('end_date.is.null,end_date.gte.' + marchStart.toISOString());

        if (marchError) throw marchError;

        // Get January active students
        const { data: janStudents, error: janError } = await supabase
          .from('enrollments')
          .select('student_id')
          .eq('gym_id', gymId)
          .lte('start_date', janEnd.toISOString())
          .or('end_date.is.null,end_date.gte.' + janStart.toISOString());

        if (janError) throw janError;

        // Calculate metrics
        const totalActive = new Set(activeStudents.map(s => s.student_id)).size;
        const febActive = new Set(febStudents.map(s => s.student_id));
        const marchActive = new Set(marchStudents.map(s => s.student_id));
        const janActive = new Set(janStudents.map(s => s.student_id));

        const retentionRateMarch = febActive.size > 0 
          ? ([...febActive].filter(id => marchActive.has(id)).length / febActive.size) * 100 
          : 0;

        const retentionRateFeb = janActive.size > 0 
          ? ([...janActive].filter(id => febActive.has(id)).length / janActive.size) * 100 
          : 0;

        setTotalActiveStudents(totalActive);
        setRetentionRate(retentionRateMarch);
        setRetentionRateChange(retentionRateMarch - retentionRateFeb);
        setPercentageChange(marchActive.size > 0 ? ((totalActive - marchActive.size) / marchActive.size) * 100 : 0);
        setError(null);
      } catch (err: any) {
        console.error("Error fetching enrollment metrics:", err);
        setError(err.message || "Failed to load enrollment data");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [gymId]);

  return {
    totalActiveStudents,
    percentageChange,
    retentionRate,
    retentionRateChange,
    loading,
    error
  };
}
