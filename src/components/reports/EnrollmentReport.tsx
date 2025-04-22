import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { FileChartLine, Users, Loader2, AlertCircle } from "lucide-react";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from '@/lib/utils';

// Mock data for class distribution and top classes (still used in other sections)
const CLASS_DISTRIBUTION = [
  { name: 'Yoga', value: 35, color: '#8884d8' },
  { name: 'Cardio', value: 25, color: '#82ca9d' },
  { name: 'Strength', value: 20, color: '#ffc658' },
  { name: 'Dance', value: 15, color: '#ff8042' },
  { name: 'Martial Arts', value: 5, color: '#0088fe' }
];

const TOP_CLASSES = [
  { name: 'Morning Yoga', enrollment: 28, capacity: 30, instructor: 'Sarah Johnson' },
  { name: 'HIIT Cardio', enrollment: 24, capacity: 25, instructor: 'Mike Peterson' },
  { name: 'Strength Training', enrollment: 22, capacity: 25, instructor: 'David Miller' },
  { name: 'Dance Fusion', enrollment: 20, capacity: 20, instructor: 'Emma Wilson' },
  { name: 'Kickboxing', enrollment: 18, capacity: 20, instructor: 'Robert Chen' }
];

// Type definitions for query results
interface EnrollmentRecord {
  student_id: string;
  start_date: string;
  end_date: string | null;
}

interface ClassRecord {
  id: string;
  max_students: number; // Using max_students which exists in the classes table
}

interface EnrollmentTrend {
  month: string;
  newStudents: number;
  renewals: number;
}

export function EnrollmentReport() {
  const { profile, loading: authLoading } = useAuth();
  const [totalActiveStudents, setTotalActiveStudents] = useState<number | null>(null);
  const [currentMonthActiveCount, setCurrentMonthActiveCount] = useState<number | null>(null);
  const [previousMonthActiveCount, setPreviousMonthActiveCount] = useState<number | null>(null);
  const [percentageChange, setPercentageChange] = useState<number>(0);
  const [retentionRate, setRetentionRate] = useState<number | null>(null);
  const [retentionRateChange, setRetentionRateChange] = useState<number>(0);
  const [classCapacity, setClassCapacity] = useState<number | null>(null);
  const [classCapacityChange, setClassCapacityChange] = useState<number>(0);
  const [enrollmentTrends, setEnrollmentTrends] = useState<EnrollmentTrend[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      console.log("Starting fetchData...");
      if (!profile?.gym_id) {
        console.log("No gym_id found in profile.");
        setError("Unable to fetch data. No gym associated with your account.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);

        // Calculate metrics that do not depend on the classes table first
        console.log("Fetching total active students...");
        // Fetch total active students (currently enrolled in a class)
        const currentDate = new Date('2025-04-20'); // Current date: April 20, 2025
        let totalActiveCount = 0;

        // First attempt: Use join to fetch active students
        const { data: activeStudentsData, error: joinError } = await supabase
          .from('students')
          .select(
            `*,
            enrollments!inner (
              start_date,
              end_date
            )`,
            { count: 'exact', head: true }
          )
          .eq('gym_id', profile.gym_id)
          .lte('enrollments.start_date', currentDate.toISOString())
          .not('enrollments.end_date', 'is', null)
          .gte('enrollments.end_date', currentDate.toISOString())
          .or(`enrollments.end_date.is.null`);

        if (joinError) {
          console.error("Join query failed for total active students:", joinError);
          // Fallback: Fetch enrollments separately
          console.log("Falling back to separate enrollments fetch...");
          const { data: studentsData, error: studentsError } = await supabase
            .from('students')
            .select('id')
            .eq('gym_id', profile.gym_id);

          if (studentsError) throw studentsError;

          const studentIds = studentsData.map(student => student.id);
          console.log(`Found ${studentIds.length} students for gym_id ${profile.gym_id}`);

          const { data: enrollmentsData, error: enrollmentsError } = await supabase
            .from('enrollments')
            .select('student_id, start_date, end_date')
            .in('student_id', studentIds)
            .lte('start_date', currentDate.toISOString());

          if (enrollmentsError) throw enrollmentsError;

          const activeStudentIds = new Set(
            enrollmentsData
              .filter(enrollment => {
                const startDate = new Date(enrollment.start_date);
                const endDate = enrollment.end_date ? new Date(enrollment.end_date) : null;
                const today = new Date(currentDate);
                return startDate <= today && (endDate === null || endDate >= today);
              })
              .map(enrollment => enrollment.student_id)
          );

          totalActiveCount = activeStudentIds.size;
          console.log(`Total active students (fallback): ${totalActiveCount}`);
        } else {
          totalActiveCount = activeStudentsData;
          console.log(`Total active students (join): ${totalActiveCount}`);
        }

        // Define date ranges for current and previous months
        const currentMonthStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
        const currentMonthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
        const previousMonthStart = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
        const previousMonthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth(), 0);

        console.log("Fetching current month active count (April 2025)...");
        // Fetch current month active count (April 2025)
        let currentActiveCount = 0;
        const { data: currentActiveData, error: currentJoinError } = await supabase
          .from("students")
          .select(
            `*,
            enrollments!inner (
              start_date,
              end_date
            )`,
            { count: "exact", head: true }
          )
          .eq("gym_id", profile.gym_id)
          .gte("created_at", currentMonthStart.toISOString())
          .lte("created_at", currentMonthEnd.toISOString())
          .lte('enrollments.start_date', currentDate.toISOString())
          .not('enrollments.end_date', 'is', null)
          .gte('enrollments.end_date', currentDate.toISOString())
          .or(`enrollments.end_date.is.null`);

        if (currentJoinError) {
          console.error("Current month join query failed:", currentJoinError);
          // Fallback: Use the same enrollments data filtered by created_at
          console.log("Falling back to separate enrollments fetch for current month...");
          const { data: studentsData, error: studentsError } = await supabase
            .from('students')
            .select('id')
            .eq('gym_id', profile.gym_id)
            .gte("created_at", currentMonthStart.toISOString())
            .lte("created_at", currentMonthEnd.toISOString());

          if (studentsError) throw studentsError;

          const studentIds = studentsData.map(student => student.id);
          console.log(`Found ${studentIds.length} students for current month`);

          const { data: enrollmentsData, error: enrollmentsError } = await supabase
            .from('enrollments')
            .select('student_id, start_date, end_date')
            .in('student_id', studentIds)
            .lte('start_date', currentDate.toISOString());

          if (enrollmentsError) throw enrollmentsError;

          const activeStudentIds = new Set(
            enrollmentsData
              .filter(enrollment => {
                const startDate = new Date(enrollment.start_date);
                const endDate = enrollment.end_date ? new Date(enrollment.end_date) : null;
                const today = new Date(currentDate);
                return startDate <= today && (endDate === null || endDate >= today);
              })
              .map(enrollment => enrollment.student_id)
          );

          currentActiveCount = activeStudentIds.size;
          console.log(`Current month active count (fallback): ${currentActiveCount}`);
        } else {
          currentActiveCount = currentActiveData || 0;
          console.log(`Current month active count (join): ${currentActiveCount}`);
        }

        console.log("Fetching previous month active count (March 2025)...");
        // Fetch previous month active count (March 2025)
        let previousActiveCount = 0;
        const { data: previousActiveData, error: previousJoinError } = await supabase
          .from("students")
          .select(
            `*,
            enrollments!inner (
              start_date,
              end_date
            )`,
            { count: "exact", head: true }
          )
          .eq("gym_id", profile.gym_id)
          .gte("created_at", previousMonthStart.toISOString())
          .lte("created_at", previousMonthEnd.toISOString())
          .lte('enrollments.start_date', currentDate.toISOString())
          .not('enrollments.end_date', 'is', null)
          .gte('enrollments.end_date', currentDate.toISOString())
          .or(`enrollments.end_date.is.null`);

        if (previousJoinError) {
          console.error("Previous month join query failed:", previousJoinError);
          // Fallback: Use the same enrollments data filtered by created_at
          console.log("Falling back to separate enrollments fetch for previous month...");
          const { data: studentsData, error: studentsError } = await supabase
            .from('students')
            .select('id')
            .eq('gym_id', profile.gym_id)
            .gte("created_at", previousMonthStart.toISOString())
            .lte("created_at", previousMonthEnd.toISOString());

          if (studentsError) throw studentsError;

          const studentIds = studentsData.map(student => student.id);
          console.log(`Found ${studentIds.length} students for previous month`);

          const { data: enrollmentsData, error: enrollmentsError } = await supabase
            .from('enrollments')
            .select('student_id, start_date, end_date')
            .in('student_id', studentIds)
            .lte('start_date', currentDate.toISOString());

          if (enrollmentsError) throw enrollmentsError;

          const activeStudentIds = new Set(
            enrollmentsData
              .filter(enrollment => {
                const startDate = new Date(enrollment.start_date);
                const endDate = enrollment.end_date ? new Date(enrollment.end_date) : null;
                const today = new Date(currentDate);
                return startDate <= today && (endDate === null || endDate >= today);
              })
              .map(enrollment => enrollment.student_id)
          );

          previousActiveCount = activeStudentIds.size;
          console.log(`Previous month active count (fallback): ${previousActiveCount}`);
        } else {
          previousActiveCount = previousActiveData || 0;
          console.log(`Previous month active count (join): ${previousActiveCount}`);
        }

        // Calculate percentage change based on active students
        let change = 0; // Default to 0 instead of null
        if (previousActiveCount && previousActiveCount > 0) {
          change = ((currentActiveCount - previousActiveCount) / previousActiveCount) * 100;
        }
        console.log(`Percentage change in active students: ${change}%`);

        console.log("Calculating retention rate...");
        // Calculate retention rate for March 2025 (February 2025 to March 2025)
        const marchStart = new Date(2025, 2, 1); // March 1, 2025
        const marchEnd = new Date(2025, 2, 31); // March 31, 2025
        const febStart = new Date(2025, 1, 1); // February 1, 2025
        const febEnd = new Date(2025, 1, 28); // February 28, 2025

        // Fetch active students for February 2025
        const { data: febActiveStudents, error: febError } = await supabase
          .from('enrollments')
          .select('student_id')
          .eq('gym_id', profile.gym_id)
          .lte('start_date', febEnd.toISOString())
          .not('end_date', 'is', null)
          .gte('end_date', febStart.toISOString())
          .or(`end_date.is.null`);

        if (febError) throw febError;

        const febActiveStudentIds = new Set((febActiveStudents as EnrollmentRecord[]).map(student => student.student_id));
        console.log(`Active students in February 2025: ${febActiveStudentIds.size}`);

        // Fetch active students for March 2025
        const { data: marchActiveStudents, error: marchError } = await supabase
          .from('enrollments')
          .select('student_id')
          .eq('gym_id', profile.gym_id)
          .lte('start_date', marchEnd.toISOString())
          .not('end_date', 'is', null)
          .gte('end_date', marchStart.toISOString())
          .or(`end_date.is.null`);

        if (marchError) throw marchError;

        const marchActiveStudentIds = new Set((marchActiveStudents as EnrollmentRecord[]).map(student => student.student_id));
        console.log(`Active students in March 2025: ${marchActiveStudentIds.size}`);

        // Calculate retention rate for March 2025
        const retainedStudentsMarch = [...febActiveStudentIds].filter(studentId => marchActiveStudentIds.has(studentId)).length;
        const retentionRateMarch = febActiveStudentIds.size > 0 ? (retainedStudentsMarch / febActiveStudentIds.size) * 100 : 0;
        console.log(`Retention rate for March 2025: ${retentionRateMarch}%`);

        // Calculate retention rate for February 2025 (January 2025 to February 2025)
        const janStart = new Date(2025, 0, 1); // January 1, 2025
        const janEnd = new Date(2025, 0, 31); // January 31, 2025

        const { data: janActiveStudents, error: janError } = await supabase
          .from('enrollments')
          .select('student_id')
          .eq('gym_id', profile.gym_id)
          .lte('start_date', janEnd.toISOString())
          .not('end_date', 'is', null)
          .gte('end_date', janStart.toISOString())
          .or(`end_date.is.null`);

        if (janError) throw janError;

        const janActiveStudentIds = new Set((janActiveStudents as EnrollmentRecord[]).map(student => student.student_id));
        console.log(`Active students in January 2025: ${janActiveStudentIds.size}`);

        const retainedStudentsFeb = [...janActiveStudentIds].filter(studentId => febActiveStudentIds.has(studentId)).length;
        const retentionRateFeb = janActiveStudentIds.size > 0 ? (retainedStudentsFeb / janActiveStudentIds.size) * 100 : 0;
        console.log(`Retention rate for February 2025: ${retentionRateFeb}%`);

        // Calculate percentage change in retention rate
        const retentionChange = retentionRateMarch - retentionRateFeb;
        console.log(`Retention rate change: ${retentionChange}%`);

        // Set state for metrics that do not depend on classes table
        setTotalActiveStudents(totalActiveCount);
        setCurrentMonthActiveCount(currentActiveCount);
        setPreviousMonthActiveCount(previousActiveCount);
        setPercentageChange(change);
        setRetentionRate(retentionRateMarch);
        setRetentionRateChange(retentionChange);

        console.log("Calculating class capacity...");
        // Calculate class capacity for April 2025 (up to April 20, 2025)
        const aprilStart = new Date(2025, 3, 1); // April 1, 2025
        const aprilEnd = new Date(2025, 3, 20); // April 20, 2025

        // Fetch all classes for the gym - using max_students instead of capacity
        const { data, error: classesError } = await supabase
          .from('classes')
          .select('id, max_students') // Updated to use max_students
          .eq('gym_id', profile.gym_id);

        if (classesError) {
          console.error("Error fetching classes:", classesError);
          // Instead of throwing, set class capacity metrics to 0 and continue
          setClassCapacity(0);
          setClassCapacityChange(0);
        } else {
          // Type assertion to unknown first, then to ClassRecord[]
          const classes = (data as unknown) as ClassRecord[];
          console.log(`Found ${classes.length} classes for gym_id ${profile.gym_id}`);

          if (classes.length === 0) {
            console.log("No classes found for gym_id. Setting class capacity to 0.");
            setClassCapacity(0);
            setClassCapacityChange(0);
          } else {
            // Calculate class capacity for April 2025
            let totalFillRateApril = 0;
            let classCountApril = 0;

            for (const classItem of classes) {
              if (!classItem.max_students || classItem.max_students <= 0) {
                console.log(`Skipping class ${classItem.id} due to invalid max_students: ${classItem.max_students}`);
                continue;
              }

              const { count: enrollmentCount, error: enrollmentError } = await supabase
                .from('enrollments')
                .select('*', { count: 'exact', head: true })
                .eq('class_id', classItem.id)
                .lte('start_date', aprilEnd.toISOString())
                .not('end_date', 'is', null)
                .gte('end_date', aprilStart.toISOString())
                .or(`end_date.is.null`);

              if (enrollmentError) {
                console.error("Error fetching enrollments for class capacity:", enrollmentError);
                continue; // Skip this class but continue with others
              }

              const fillRate = enrollmentCount / classItem.max_students;
              totalFillRateApril += fillRate;
              classCountApril++;
              console.log(`Class ${classItem.id}: Enrollment count = ${enrollmentCount}, Capacity = ${classItem.max_students}, Fill rate = ${fillRate}`);
            }

            const classCapacityApril = classCountApril > 0 ? (totalFillRateApril / classCountApril) * 100 : 0;
            console.log(`Class capacity for April 2025: ${classCapacityApril}%`);

            // Calculate class capacity for March 2025
            const marchStartCapacity = new Date(2025, 2, 1); // March 1, 2025
            const marchEndCapacity = new Date(2025, 2, 31); // March 31, 2025

            let totalFillRateMarch = 0;
            let classCountMarch = 0;

            for (const classItem of classes) {
              if (!classItem.max_students || classItem.max_students <= 0) {
                console.log(`Skipping class ${classItem.id} due to invalid max_students: ${classItem.max_students}`);
                continue;
              }

              const { count: enrollmentCount, error: enrollmentError } = await supabase
                .from('enrollments')
                .select('*', { count: 'exact', head: true })
                .eq('class_id', classItem.id)
                .lte('start_date', marchEndCapacity.toISOString())
                .not('end_date', 'is', null)
                .gte('end_date', marchStartCapacity.toISOString())
                .or(`end_date.is.null`);

              if (enrollmentError) {
                console.error("Error fetching enrollments for class capacity (March):", enrollmentError);
                continue; // Skip this class but continue with others
              }

              const fillRate = enrollmentCount / classItem.max_students;
              totalFillRateMarch += fillRate;
              classCountMarch++;
              console.log(`Class ${classItem.id} (March 2025): Enrollment count = ${enrollmentCount}, Capacity = ${classItem.max_students}, Fill rate = ${fillRate}`);
            }

            const classCapacityMarch = classCountMarch > 0 ? (totalFillRateMarch / classCountMarch) * 100 : 0;
            console.log(`Class capacity for March 2025: ${classCapacityMarch}%`);

            // Calculate percentage change in class capacity
            const classCapacityChangeValue = classCapacityApril - classCapacityMarch;
            console.log(`Class capacity change: ${classCapacityChangeValue}%`);

            setClassCapacity(classCapacityApril);
            setClassCapacityChange(classCapacityChangeValue);
          }
        }

        console.log("Fetching enrollment trends data...");
        // Fetch enrollment trends for the last 6 months (Nov 2024 to Apr 2025)
        const startDate = new Date('2024-11-01'); // Start from November 2024
        const endDate = new Date('2025-04-20'); // End at April 20, 2025

        // Fetch all enrollments in the period
        const { data: allEnrollments, error: enrollmentsError } = await supabase
          .from('enrollments')
          .select('student_id, start_date, end_date')
          .eq('gym_id', profile.gym_id)
          .gte('start_date', startDate.toISOString())
          .lte('start_date', endDate.toISOString());

        if (enrollmentsError) throw enrollmentsError;

        console.log(`Fetched ${allEnrollments.length} enrollments for the period.`);

        // Group enrollments by student to find their first enrollment date
        const enrollmentsByStudent = allEnrollments.reduce((acc, enrollment) => {
          if (!acc[enrollment.student_id]) {
            acc[enrollment.student_id] = [];
          }
          acc[enrollment.student_id].push(enrollment);
          return acc;
        }, {} as Record<string, EnrollmentRecord[]>);

        // Initialize trends data for the last 6 months
        const trends: EnrollmentTrend[] = [];
        for (let i = 0; i < 6; i++) {
          const monthDate = new Date(2025, 3 - i, 1); // Start from April 2025, go back 6 months
          const monthName = monthDate.toLocaleString('default', { month: 'short' });
          trends.push({ month: monthName, newStudents: 0, renewals: 0 });
        }
        trends.reverse(); // Order from oldest to newest: Nov, Dec, Jan, Feb, Mar, Apr

        // Calculate new students and renewals for each month
        for (let i = 0; i < trends.length; i++) {
          const monthStart = new Date(2024, 10 + i, 1); // Nov 2024 to Apr 2025
          const monthEnd = new Date(2024, 10 + i + 1, 0); // Last day of the month

          // Get active students for the current month
          const activeInMonth = new Set<string>();
          for (const studentId in enrollmentsByStudent) {
            const studentEnrollments = enrollmentsByStudent[studentId];
            const isActive = studentEnrollments.some(enrollment => {
              const startDate = new Date(enrollment.start_date);
              const endDate = enrollment.end_date ? new Date(enrollment.end_date) : null;
              return startDate <= monthEnd && (endDate === null || endDate >= monthStart);
            });
            if (isActive) {
              activeInMonth.add(studentId);
            }
          }

          // Determine first enrollment month for each student
          for (const studentId in enrollmentsByStudent) {
            const studentEnrollments = enrollmentsByStudent[studentId];
            const firstEnrollment = studentEnrollments.reduce((earliest, current) => {
              const currentStart = new Date(current.start_date);
              const earliestStart = earliest ? new Date(earliest.start_date) : null;
              return !earliestStart || currentStart < earliestStart ? current : earliest;
            }, null as EnrollmentRecord | null);

            if (!firstEnrollment) continue;

            const firstStartDate = new Date(firstEnrollment.start_date);
            if (firstStartDate >= monthStart && firstStartDate <= monthEnd) {
              trends[i].newStudents++;
            }
          }

          // Calculate renewals: students who were active in a previous month and are active in this month
          if (i > 0) { // Skip the first month (Nov 2024) since there's no previous month to compare
            const previousMonthStart = new Date(2024, 10 + i - 1, 1);
            const previousMonthEnd = new Date(2024, 10 + i, 0);

            const activeInPreviousMonth = new Set<string>();
            for (const studentId in enrollmentsByStudent) {
              const studentEnrollments = enrollmentsByStudent[studentId];
              const isActive = studentEnrollments.some(enrollment => {
                const startDate = new Date(enrollment.start_date);
                const endDate = enrollment.end_date ? new Date(enrollment.end_date) : null;
                return startDate <= previousMonthEnd && (endDate === null || endDate >= previousMonthStart);
              });
              if (isActive) {
                activeInPreviousMonth.add(studentId);
              }
            }

            // Renewals are students who were active in the previous month and are active in the current month
            trends[i].renewals = [...activeInMonth].filter(studentId => activeInPreviousMonth.has(studentId)).length;
          }
        }

        console.log("Enrollment trends data:", trends);
        setEnrollmentTrends(trends);

      } catch (err: any) {
        console.error("Error fetching data:", err);
        setError(`Failed to load data: ${err.message || 'Unknown error'}. Please try again.`);
        // Ensure classCapacityChange is set even on error
        setClassCapacityChange(0);
      } finally {
        setLoading(false);
        console.log("fetchData completed.");
      }
    };

    if (!authLoading) {
      console.log("Triggering fetchData...");
      fetchData();
    }
  }, [profile?.gym_id, authLoading]);

  return (
    <div className="space-y-6">
      {/* Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Active Students</CardTitle>
          </CardHeader>
          <CardContent>
            {authLoading || loading ? (
              <div className="flex items-center space-x-2">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                <span className="text-muted-foreground text-sm">Loading...</span>
              </div>
            ) : error ? (
              <div className="flex items-center space-x-2 text-destructive">
                <AlertCircle className="h-5 w-5" />
                <span className="text-sm">{error}</span>
              </div>
            ) : (
              <>
                <div className="text-2xl font-bold">{totalActiveStudents}</div>
                <p className={cn(
                  "text-xs",
                  percentageChange >= 0 ? "text-green-600" : "text-red-600"
                )}>
                  {percentageChange >= 0 ? '↑' : '↓'} {Math.abs(percentageChange).toFixed(1)}% vs last month
                </p>
              </>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Retention Rate</CardTitle>
          </CardHeader>
          <CardContent>
            {authLoading || loading ? (
              <div className="flex items-center space-x-2">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                <span className="text-muted-foreground text-sm">Loading...</span>
              </div>
            ) : error ? (
              <div className="flex items-center space-x-2 text-destructive">
                <AlertCircle className="h-5 w-5" />
                <span className="text-sm">{error}</span>
              </div>
            ) : (
              <>
                <div className="text-2xl font-bold">{retentionRate ? retentionRate.toFixed(1) : '0'}%</div>
                <p className={cn(
                  "text-xs",
                  retentionRateChange >= 0 ? "text-green-600" : "text-red-600"
                )}>
                  {retentionRateChange >= 0 ? '↑' : '↓'} {Math.abs(retentionRateChange).toFixed(1)}% vs last month
                </p>
              </>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Class Capacity</CardTitle>
          </CardHeader>
          <CardContent>
            {authLoading || loading ? (
              <div className="flex items-center space-x-2">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                <span className="text-muted-foreground text-sm">Loading...</span>
              </div>
            ) : error ? (
              <div className="flex items-center space-x-2 text-destructive">
                <AlertCircle className="h-5 w-5" />
                <span className="text-sm">{error}</span>
              </div>
            ) : (
              <>
                <div className="text-2xl font-bold">{classCapacity !== null ? classCapacity.toFixed(1) : '0'}%</div>
                <p className={cn(
                  "text-xs",
                  classCapacityChange >= 0 ? "text-green-600" : "text-red-600"
                )}>
                  {classCapacityChange >= 0 ? '↑' : '↓'} {Math.abs(classCapacityChange).toFixed(1)}% vs last month
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <Card>
        <CardHeader>
          <CardTitle>Enrollment Trends</CardTitle>
          <CardDescription>Monthly enrollment statistics</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={enrollmentTrends}
                margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="newStudents" name="New Students" fill="#8884d8" />
                <Bar dataKey="renewals" name="Renewals" fill="#82ca9d" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
        <CardFooter className="flex justify-between text-sm text-muted-foreground">
          <span>Updated daily</span>
          <span className="flex items-center">
            <FileChartLine className="mr-1 h-4 w-4" />
            Last updated: Today
          </span>
        </CardFooter>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Class Distribution</CardTitle>
            <CardDescription>Enrollment by class type</CardDescription>
          </CardHeader>
          <CardContent>
            <div
