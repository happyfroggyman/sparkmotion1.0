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
import { FileChartLine, Users } from "lucide-react";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from '@/lib/utils';
import { MetricsCard } from "./enrollment/MetricsCard";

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

const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff8042', '#0088fe'];

// Type definitions for query results
interface StudentRecord {
  id: string;
  created_at: string;
}

interface EnrollmentRecord {
  student_id: string;
  class_id: string;
  start_date: string;
  end_date: string | null;
}

interface ClassRecord {
  id: string;
  max_students: number;
  class_type_id: string;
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
  const [classDistribution, setClassDistribution] = useState<{ name: string; value: number; color: string }[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      console.log("Starting fetchData...");
      const startTime = performance.now(); // Start timing

      // Clear previous errors
      setError(null);
      setLoading(true);

      if (!profile?.gym_id) {
        setError("Unable to fetch data. No gym associated with your account.");
        setLoading(false);
        return;
      }

      const currentDate = new Date('2025-04-20'); // Current date: April 20, 2025
      const startDate = new Date('2024-11-01'); // For enrollment trends
      const endDate = new Date('2025-04-20'); // For enrollment trends

      // Define date ranges for metrics
      const currentMonthStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
      const currentMonthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
      const previousMonthStart = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
      const previousMonthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth(), 0);
      const marchStart = new Date(2025, 2, 1); // March 1, 2025
      const marchEnd = new Date(2025, 2, 31); // March 31, 2025
      const febStart = new Date(2025, 1, 1); // February 1, 2025
      const febEnd = new Date(2025, 1, 28); // February 28, 2025
      const janStart = new Date(2025, 0, 1); // January 1, 2025
      const janEnd = new Date(2025, 0, 31); // January 31, 2025
      const aprilStart = new Date(2025, 3, 1); // April 1, 2025
      const aprilEnd = new Date(2025, 3, 20); // April 20, 2025
      const marchStartCapacity = new Date(2025, 2, 1); // March 1, 2025
      const marchEndCapacity = new Date(2025, 2, 31); // March 31, 2025

      try {
        // Fetch all required data in parallel
        console.log("Fetching all data in parallel...");
        const dataFetchStart = performance.now();
        const [studentsResponse, enrollmentsResponse, classesResponse, classTypesResponse] = await Promise.all([
          supabase
            .from('students')
            .select('id, created_at')
            .eq('gym_id', profile.gym_id),
          supabase
            .from('enrollments')
            .select('student_id, class_id, start_date, end_date')
            .eq('gym_id', profile.gym_id)
            .gte('start_date', janStart.toISOString())
            .lte('start_date', endDate.toISOString()),
          supabase
            .from('classes')
            .select('id, max_students, class_type_id')
            .eq('gym_id', profile.gym_id),
          supabase
            .from('class_types')
            .select('id, name')
            .eq('gym_id', profile.gym_id),
        ]);
        const dataFetchEnd = performance.now();
        console.log(`Data fetching took ${dataFetchEnd - dataFetchStart} ms`);

        // Handle errors
        if (studentsResponse.error) {
          console.error("Error fetching students:", studentsResponse.error);
          throw studentsResponse.error;
        }
        if (enrollmentsResponse.error) {
          console.error("Error fetching enrollments:", enrollmentsResponse.error);
          throw enrollmentsResponse.error;
        }
        if (classesResponse.error) {
          console.error("Error fetching classes:", classesResponse.error);
          throw classesResponse.error;
        }
        if (classTypesResponse.error) {
          console.error("Error fetching class types:", classTypesResponse.error);
          throw classTypesResponse.error;
        }

        // Explicitly type the responses to fix TypeScript errors
        const students = studentsResponse.data as StudentRecord[];
        const allEnrollments = enrollmentsResponse.data as EnrollmentRecord[];
        const classes = classesResponse.data as ClassRecord[];
        const classTypes = classTypesResponse.data as { id: string; name: string }[];

        console.log(`Fetched ${students.length} students, ${allEnrollments.length} enrollments, ${classes.length} classes`);

        // Calculate Total Active Students
        console.log("Calculating total active students...");
        const studentIds = students.map(student => student.id);
        const activeStudentIds = new Set(
          allEnrollments
            .filter(enrollment => {
              const startDate = new Date(enrollment.start_date);
              const endDate = enrollment.end_date ? new Date(enrollment.end_date) : null;
              const today = new Date(currentDate);
              return startDate <= today && (endDate === null || endDate >= today);
            })
            .map(enrollment => enrollment.student_id)
        );
        const totalActiveCount = activeStudentIds.size;
        console.log(`Total active students: ${totalActiveCount}`);

        // Calculate Current Month Active Count (April 2025)
        console.log("Calculating current month active count (April 2025)...");
        const currentMonthStudents = students.filter(student => {
          const createdAt = new Date(student.created_at);
          return createdAt >= currentMonthStart && createdAt <= currentMonthEnd;
        });
        const currentMonthStudentIds = currentMonthStudents.map(student => student.id);
        const currentActiveStudentIds = new Set(
          allEnrollments
            .filter(enrollment => {
              const startDate = new Date(enrollment.start_date);
              const endDate = enrollment.end_date ? new Date(enrollment.end_date) : null;
              const today = new Date(currentDate);
              return (
                currentMonthStudentIds.includes(enrollment.student_id) &&
                startDate <= today &&
                (endDate === null || endDate >= today)
              );
            })
            .map(enrollment => enrollment.student_id)
        );
        const currentActiveCount = currentActiveStudentIds.size;
        console.log(`Current month active count: ${currentActiveCount}`);

        // Calculate Previous Month Active Count (March 2025)
        console.log("Calculating previous month active count (March 2025)...");
        const previousMonthStudents = students.filter(student => {
          const createdAt = new Date(student.created_at);
          return createdAt >= previousMonthStart && createdAt <= previousMonthEnd;
        });
        const previousMonthStudentIds = previousMonthStudents.map(student => student.id);
        const previousActiveStudentIds = new Set(
          allEnrollments
            .filter(enrollment => {
              const startDate = new Date(enrollment.start_date);
              const endDate = enrollment.end_date ? new Date(enrollment.end_date) : null;
              const today = new Date(currentDate);
              return (
                previousMonthStudentIds.includes(enrollment.student_id) &&
                startDate <= today &&
                (endDate === null || endDate >= today)
              );
            })
            .map(enrollment => enrollment.student_id)
        );
        const previousActiveCount = previousActiveStudentIds.size;
        console.log(`Previous month active count: ${previousActiveCount}`);

        // Calculate percentage change
        let change = 0;
        if (previousActiveCount && previousActiveCount > 0) {
          change = ((currentActiveCount - previousActiveCount) / previousActiveCount) * 100;
        }
        console.log(`Percentage change in active students: ${change}%`);

        // Calculate Retention Rate
        console.log("Calculating retention rate...");
        const febActiveStudentIds = new Set(
          allEnrollments
            .filter(enrollment => {
              const startDate = new Date(enrollment.start_date);
              const endDate = enrollment.end_date ? new Date(enrollment.end_date) : null;
              return startDate <= febEnd && (endDate === null || endDate >= febStart);
            })
            .map(enrollment => enrollment.student_id)
        );
        console.log(`Active students in February 2025: ${febActiveStudentIds.size}`);

        const marchActiveStudentIds = new Set(
          allEnrollments
            .filter(enrollment => {
              const startDate = new Date(enrollment.start_date);
              const endDate = enrollment.end_date ? new Date(enrollment.end_date) : null;
              return startDate <= marchEnd && (endDate === null || endDate >= marchStart);
            })
            .map(enrollment => enrollment.student_id)
        );
        console.log(`Active students in March 2025: ${marchActiveStudentIds.size}`);

        const retainedStudentsMarch = [...febActiveStudentIds].filter(studentId => marchActiveStudentIds.has(studentId)).length;
        const retentionRateMarch = febActiveStudentIds.size > 0 ? (retainedStudentsMarch / febActiveStudentIds.size) * 100 : 0;
        console.log(`Retention rate for March 2025: ${retentionRateMarch}%`);

        const janActiveStudentIds = new Set(
          allEnrollments
            .filter(enrollment => {
              const startDate = new Date(enrollment.start_date);
              const endDate = enrollment.end_date ? new Date(enrollment.end_date) : null;
              return startDate <= janEnd && (endDate === null || endDate >= janStart);
            })
            .map(enrollment => enrollment.student_id)
        );
        console.log(`Active students in January 2025: ${janActiveStudentIds.size}`);

        const retainedStudentsFeb = [...janActiveStudentIds].filter(studentId => febActiveStudentIds.has(studentId)).length;
        const retentionRateFeb = janActiveStudentIds.size > 0 ? (retainedStudentsFeb / janActiveStudentIds.size) * 100 : 0;
        console.log(`Retention rate for February 2025: ${retentionRateFeb}%`);

        const retentionChange = retentionRateMarch - retentionRateFeb;
        console.log(`Retention rate change: ${retentionChange}%`);

        // Set state for metrics that do not depend on classes table
        setTotalActiveStudents(totalActiveCount);
        setCurrentMonthActiveCount(currentActiveCount);
        setPreviousMonthActiveCount(previousActiveCount);
        setPercentageChange(change);
        setRetentionRate(retentionRateMarch);
        setRetentionRateChange(retentionChange);

        // Calculate Class Capacity
        console.log("Calculating class capacity...");
        let totalFillRateApril = 0;
        let classCountApril = 0;
        let totalFillRateMarch = 0;
        let classCountMarch = 0;

        for (const classItem of classes) {
          if (!classItem.max_students || classItem.max_students <= 0) {
            console.log(`Skipping class ${classItem.id} due to invalid max_students: ${classItem.max_students}`);
            continue;
          }

          // Explicitly filter enrollments for this class
          const classEnrollments = allEnrollments.filter(enrollment => enrollment.class_id === classItem.id);

          // April 2025
          const aprilEnrollments = classEnrollments.filter(enrollment => {
            const startDate = new Date(enrollment.start_date);
            const endDate = enrollment.end_date ? new Date(enrollment.end_date) : null;
            return startDate <= aprilEnd && (endDate === null || endDate >= aprilStart);
          });
          const aprilEnrollmentCount = aprilEnrollments.length;
          const aprilFillRate = aprilEnrollmentCount / classItem.max_students;
          totalFillRateApril += aprilFillRate;
          classCountApril++;
          console.log(`Class ${classItem.id}: Enrollment count (April) = ${aprilEnrollmentCount}, Capacity = ${classItem.max_students}, Fill rate = ${aprilFillRate}`);

          // March 2025
          const marchEnrollments = classEnrollments.filter(enrollment => {
            const startDate = new Date(enrollment.start_date);
            const endDate = enrollment.end_date ? new Date(enrollment.end_date) : null;
            return startDate <= marchEndCapacity && (endDate === null || endDate >= marchStartCapacity);
          });
          const marchEnrollmentCount = marchEnrollments.length;
          const marchFillRate = marchEnrollmentCount / classItem.max_students;
          totalFillRateMarch += marchFillRate;
          classCountMarch++;
          console.log(`Class ${classItem.id} (March 2025): Enrollment count = ${marchEnrollmentCount}, Capacity = ${classItem.max_students}, Fill rate = ${marchFillRate}`);
        }

        const classCapacityApril = classCountApril > 0 ? (totalFillRateApril / classCountApril) * 100 : 0;
        console.log(`Class capacity for April 2025: ${classCapacityApril}%`);

        const classCapacityMarch = classCountMarch > 0 ? (totalFillRateMarch / classCountMarch) * 100 : 0;
        console.log(`Class capacity for March 2025: ${classCapacityMarch}%`);

        const classCapacityChangeValue = classCapacityApril - classCapacityMarch;
        console.log(`Class capacity change: ${classCapacityChangeValue}%`);

        setClassCapacity(classCapacityApril);
        setClassCapacityChange(classCapacityChangeValue);

        // Calculate Class Distribution for Pie Chart
        const classTypeEnrollments: Record<string, number> = {};
        const classTypeNames: Record<string, string> = {};

        classTypes.forEach((ct) => {
          classTypeNames[ct.id] = ct.name;
          classTypeEnrollments[ct.id] = 0;
        });

        for (const enrollment of allEnrollments) {
          const classItem = classes.find(c => c.id === enrollment.class_id);
          if (classItem && classItem.class_type_id && classTypeEnrollments[classItem.class_type_id] !== undefined) {
            classTypeEnrollments[classItem.class_type_id]++;
          }
        }

        const distributionData = Object.entries(classTypeEnrollments)
          .filter(([_, count]) => count > 0)
          .map(([classTypeId, count], index) => ({
            name: classTypeNames[classTypeId] || 'Unknown',
            value: count,
            color: COLORS[index % COLORS.length],
          }));

        setClassDistribution(distributionData);

        // Calculate Enrollment Trends
        console.log("Calculating enrollment trends...");
        const trends: EnrollmentTrend[] = [];
        const activeStudentsByMonth: { [month: string]: Set<string> } = {};

        // Initialize trends and precompute active students for each month
        for (let i = 0; i < 6; i++) {
          const monthDate = new Date(2025, 3 - i, 1); // Start from April 2025, go back 6 months
          const monthName = monthDate.toLocaleString('default', { month: 'short' });
          const monthStart = new Date(2024, 10 + i, 1); // Nov 2024 to Apr 2025
          const monthEnd = new Date(2024, 10 + i + 1, 0); // Last day of the month

          // Precompute active students for the month
          const activeInMonth = new Set<string>();
          for (const enrollment of allEnrollments) {
            const startDate = new Date(enrollment.start_date);
            const endDate = enrollment.end_date ? new Date(enrollment.end_date) : null;
            if (startDate <= monthEnd && (endDate === null || endDate >= monthStart)) {
              activeInMonth.add(enrollment.student_id);
            }
          }
          activeStudentsByMonth[monthName] = activeInMonth;

          trends.push({ month: monthName, newStudents: 0, renewals: 0 });
        }
        trends.reverse(); // Order from oldest to newest: Nov, Dec, Jan, Feb, Mar, Apr

        // Group enrollments by student to find their first enrollment date
        const enrollmentsByStudent = allEnrollments.reduce((acc, enrollment) => {
          if (!acc[enrollment.student_id]) {
            acc[enrollment.student_id] = [];
          }
          acc[enrollment.student_id].push(enrollment);
          return acc;
        }, {} as Record<string, EnrollmentRecord[]>);

        // Calculate new students and renewals
        for (let i = 0; i < trends.length; i++) {
          const monthStart = new Date(2024, 10 + i, 1);
          const monthEnd = new Date(2024, 10 + i + 1, 0);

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

          // Calculate renewals
          if (i > 0) {
            const previousMonthName = trends[i - 1].month;
            const activeInPreviousMonth = activeStudentsByMonth[previousMonthName];
            const activeInCurrentMonth = activeStudentsByMonth[trends[i].month];
            trends[i].renewals = [...activeInCurrentMonth].filter(studentId => activeInPreviousMonth.has(studentId)).length;
          }
        }

        console.log("Enrollment trends data:", trends);
        setEnrollmentTrends(trends);

        setLoading(false);
        const endTime = performance.now();
        console.log(`fetchData completed in ${endTime - startTime} ms`);
      } catch (err: any) {
        console.error("Error in fetchData:", err);
        setError(`Failed to load data: ${err.message || 'Unknown error'}. Please try again.`);
        setLoading(false);
      }
    };

    // Only call fetchData when authLoading is false and profile.gym_id is available
    if (!authLoading && profile?.gym_id) {
      console.log("Triggering fetchData...");
      fetchData();
    } else if (!authLoading && !profile?.gym_id) {
      console.log("No gym_id available after auth loading complete.");
      setError("Unable to fetch data. No gym associated with your account.");
      setLoading(false);
    }
  }, [authLoading, profile?.gym_id]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MetricsCard 
          title="Total Active Students"
          value={totalActiveStudents}
          loading={authLoading || loading}
          error={error}
          changeValue={percentageChange}
        />
        <MetricsCard 
          title="Retention Rate"
          value={retentionRate}
          loading={authLoading || loading}
          error={error}
          changeValue={retentionRateChange}
          format={(v) => `${v.toFixed(1)}%`}
        />
        <MetricsCard 
          title="Class Capacity"
          value={classCapacity}
          loading={authLoading || loading}
          error={error}
          changeValue={classCapacityChange}
          format={(v) => `${v.toFixed(1)}%`}
        />
      </div>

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
            <div className="h-64">
              {classDistribution.length === 0 ? (
                <p>No enrollment data available for class types.</p>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={classDistribution}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {classDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle>Top Classes</CardTitle>
              <CardDescription>Classes with highest enrollment</CardDescription>
            </div>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Class</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Instructor</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {TOP_CLASSES.map((classItem) => (
                  <TableRow key={classItem.name}>
                    <TableCell className="font-medium">{classItem.name}</TableCell>
                    <TableCell>
                      {classItem.enrollment === classItem.capacity ? (
                        <Badge variant="destructive">Full</Badge>
                      ) : classItem.enrollment >= classItem.capacity * 0.9 ? (
                        <Badge variant="secondary">Almost Full</Badge>
                      ) : (
                        <Badge variant="default">Available</Badge>
                      )}
                    </TableCell>
                    <TableCell>{classItem.instructor}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
