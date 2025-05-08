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
import { FileChartLine, Users, PieChart as PieChartIcon } from "lucide-react";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from '@/lib/utils';
import { MetricsCard } from "./enrollment/MetricsCard";

// Default colors for the pie chart
const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff8042', '#0088fe', '#00c49f', '#ffbb28', '#ff6f61'];

const TOP_CLASSES = [
  { name: 'Morning Yoga', enrollment: 28, capacity: 30, instructor: 'Sarah Johnson' },
  { name: 'HIIT Cardio', enrollment: 24, capacity: 25, instructor: 'Mike Peterson' },
  { name: 'Strength Training', enrollment: 22, capacity: 25, instructor: 'David Miller' },
  { name: 'Dance Fusion', enrollment: 20, capacity: 20, instructor: 'Emma Wilson' },
  { name: 'Kickboxing', enrollment: 18, capacity: 20, instructor: 'Robert Chen' }
];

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
}

interface ClassTypeDistribution {
  name: string;
  value: number;
  color: string;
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
  const [classDistribution, setClassDistribution] = useState<ClassTypeDistribution[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch class distribution data
  useEffect(() => {
    const fetchClassDistribution = async () => {
      if (!profile?.gym_id) return;

      try {
        // Step 1: Get all class types for this gym
        const { data: classTypesData, error: classTypesError } = await supabase
          .from('class_types')
          .select('id, name')
          .eq('gym_id', profile.gym_id)
          .order('name', { ascending: true });

        if (classTypesError) {
          console.error('Error fetching class types:', classTypesError);
          return;
        }

        // If no class types exist yet, use default data
        if (!classTypesData || classTypesData.length === 0) {
          setClassDistribution([
            { name: 'Yoga', value: 35, color: '#8884d8' },
            { name: 'Cardio', value: 25, color: '#82ca9d' },
            { name: 'Strength', value: 20, color: '#ffc658' },
            { name: 'Dance', value: 15, color: '#ff8042' },
            { name: 'Martial Arts', value: 5, color: '#0088fe' }
          ]);
          return;
        }

        // Step 2: Get all classes for this gym
        const { data: classesData, error: classesError } = await supabase
          .from('classes')
          .select('id, class_type_id')
          .eq('gym_id', profile.gym_id);

        if (classesError) {
          console.error('Error fetching classes:', classesError);
          return;
        }

        // Calculate total number of classes
        const totalClasses = classesData?.length || 0;

        // Count classes by class type
        const classCountsByType: Record<string, number> = {};
        classTypesData.forEach(type => {
          classCountsByType[type.id] = 0;
        });

        classesData?.forEach(cls => {
          if (cls.class_type_id && classCountsByType.hasOwnProperty(cls.class_type_id)) {
            classCountsByType[cls.class_type_id]++;
          }
        });

        // Create distribution data with percentages and colors
        const distributionData = classTypesData.map((type, index) => {
          const count = classCountsByType[type.id] || 0;
          const percentage = totalClasses > 0 ? (count / totalClasses) * 100 : 0;

          return {
            name: type.name,
            value: percentage,
            color: COLORS[index % COLORS.length]
          };
        });

        // Filter out any class types with 0 classes if needed
        const filteredDistribution = distributionData.filter(item => item.value > 0);

        // If we have data, update the state
        if (filteredDistribution.length > 0) {
          setClassDistribution(filteredDistribution);
        } else {
          // Use default data if no classes found
          setClassDistribution([
            { name: 'Yoga', value: 35, color: '#8884d8' },
            { name: 'Cardio', value: 25, color: '#82ca9d' },
            { name: 'Strength', value: 20, color: '#ffc658' },
            { name: 'Dance', value: 15, color: '#ff8042' },
            { name: 'Martial Arts', value: 5, color: '#0088fe' }
          ]);
        }
      } catch (error) {
        console.error('Error fetching class distribution:', error);
      }
    };

    if (!authLoading && profile?.gym_id) {
      fetchClassDistribution();
    }
  }, [authLoading, profile?.gym_id]);

  useEffect(() => {
    const fetchData = async () => {
      console.log("Starting fetchData...");
      const startTime = performance.now();

      setError(null);
      setLoading(true);

      if (!profile?.gym_id) {
        setError("Unable to fetch data. No gym associated with your account.");
        setLoading(false);
        return;
      }

      const currentDate = new Date('2025-04-20');
      const startDate = new Date('2024-11-01');
      const endDate = new Date('2025-04-20');

      const currentMonthStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
      const currentMonthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
      const previousMonthStart = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
      const previousMonthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth(), 0);
      const marchStart = new Date(2025, 2, 1);
      const marchEnd = new Date(2025, 2, 31);
      const febStart = new Date(2025, 1, 1);
      const febEnd = new Date(2025, 1, 28);
      const janStart = new Date(2025, 0, 1);
      const janEnd = new Date(2025, 0, 31);
      const aprilStart = new Date(2025, 3, 1);
      const aprilEnd = new Date(2025, 3, 20);
      const marchStartCapacity = new Date(2025, 2, 1);
      const marchEndCapacity = new Date(2025, 2, 31);

      const dataFetchStart = performance.now();
      const [studentsResponse, enrollmentsResponse, classesResponse] = await Promise.all([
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
          .select('id, max_students')
          .eq('gym_id', profile.gym_id),
      ]);
      const dataFetchEnd = performance.now();
      console.log(`Data fetching took ${dataFetchEnd - dataFetchStart} ms`);

      if (studentsResponse.error) {
        setError("Error fetching students: " + studentsResponse.error.message);
        setLoading(false);
        return;
      }
      if (enrollmentsResponse.error) {
        setError("Error fetching enrollments: " + enrollmentsResponse.error.message);
        setLoading(false);
        return;
      }
      if (classesResponse.error) {
        setError("Error fetching classes: " + classesResponse.error.message);
        setLoading(false);
        return;
      }

      const students = studentsResponse.data as StudentRecord[];
      const enrollments = enrollmentsResponse.data as EnrollmentRecord[];
      const classes = classesResponse.data as ClassRecord[];

      console.log(`Fetched ${students.length} students, ${enrollments.length} enrollments, ${classes.length} classes`);

      const studentIds = students.map(student => student.id);
      const activeStudentIds = new Set(
        enrollments
          .filter(enrollment => {
            const startDate = new Date(enrollment.start_date);
            const endDate = enrollment.end_date ? new Date(enrollment.end_date) : null;
            const today = currentDate;
            return startDate <= today && (endDate === null || endDate >= today);
          })
          .map(enrollment => enrollment.student_id)
      );
      const totalActiveCount = activeStudentIds.size;
      console.log(`Total active students: ${totalActiveCount}`);

      const currentMonthStudentIds = students
        .filter(student => {
          const createdAt = new Date(student.created_at);
          return createdAt >= currentMonthStart && createdAt <= currentMonthEnd;
        })
        .map(student => student.id);
      const currentActiveStudentIds = new Set(
        enrollments
          .filter(enrollment => {
            const startDate = new Date(enrollment.start_date);
            const endDate = enrollment.end_date ? new Date(enrollment.end_date) : null;
            const today = currentDate;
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

      const previousMonthStudentIds = students
        .filter(student => {
          const createdAt = new Date(student.created_at);
          return createdAt >= previousMonthStart && createdAt <= previousMonthEnd;
        })
        .map(student => student.id);
      const previousActiveStudentIds = new Set(
        enrollments
          .filter(enrollment => {
            const startDate = new Date(enrollment.start_date);
            const endDate = enrollment.end_date ? new Date(enrollment.end_date) : null;
            const today = currentDate;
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

      let change = 0;
      if (previousActiveCount && previousActiveCount > 0) {
        change = ((currentActiveCount - previousActiveCount) / previousActiveCount) * 100;
      }
      console.log(`Percentage change in active students: ${change}%`);

      const getActiveStudentIdsInRange = (start: Date, end: Date) =>
        new Set(
          enrollments
            .filter(enrollment => {
              const startDate = new Date(enrollment.start_date);
              const endDate = enrollment.end_date ? new Date(enrollment.end_date) : null;
              return startDate <= end && (endDate === null || endDate >= start);
            })
            .map(enrollment => enrollment.student_id)
        );

      const febActiveStudentIds = getActiveStudentIdsInRange(febStart, febEnd);
      const marchActiveStudentIds = getActiveStudentIdsInRange(marchStart, marchEnd);
      const janActiveStudentIds = getActiveStudentIdsInRange(janStart, janEnd);

      console.log(`Active students in February 2025: ${febActiveStudentIds.size}`);
      console.log(`Active students in March 2025: ${marchActiveStudentIds.size}`);
      console.log(`Active students in January 2025: ${janActiveStudentIds.size}`);

      const retainedStudentsMarch = [...febActiveStudentIds].filter(id => marchActiveStudentIds.has(id)).length;
      const retentionRateMarch =
        febActiveStudentIds.size > 0 ? (retainedStudentsMarch / febActiveStudentIds.size) * 100 : 0;
      console.log(`Retention rate for March 2025: ${retentionRateMarch}%`);

      const retainedStudentsFeb = [...janActiveStudentIds].filter(id => febActiveStudentIds.has(id)).length;
      const retentionRateFeb =
        janActiveStudentIds.size > 0 ? (retainedStudentsFeb / janActiveStudentIds.size) * 100 : 0;
      console.log(`Retention rate for February 2025: ${retentionRateFeb}%`);

      const retentionChange = retentionRateMarch - retentionRateFeb;
      console.log(`Retention rate change: ${retentionChange}%`);

      setTotalActiveStudents(totalActiveCount);
      setCurrentMonthActiveCount(currentActiveCount);
      setPreviousMonthActiveCount(previousActiveCount);
      setPercentageChange(change);
      setRetentionRate(retentionRateMarch);
      setRetentionRateChange(retentionChange);

      let totalFillRateApril = 0;
      let classCountApril = 0;
      let totalFillRateMarch = 0;
      let classCountMarch = 0;

      for (const classItem of classes) {
        if (!classItem.max_students || classItem.max_students <= 0) {
          continue;
        }
        const classEnrollments = enrollments.filter(e => e.class_id === classItem.id);

        const aprilEnrollments = classEnrollments.filter(enrollment => {
          const startDate = new Date(enrollment.start_date);
          const endDate = enrollment.end_date ? new Date(enrollment.end_date) : null;
          return startDate <= aprilEnd && (endDate === null || endDate >= aprilStart);
        });
        const aprilFillRate = aprilEnrollments.length / classItem.max_students;
        totalFillRateApril += aprilFillRate;
        classCountApril++;

        const marchEnrollments = classEnrollments.filter(enrollment => {
          const startDate = new Date(enrollment.start_date);
          const endDate = enrollment.end_date ? new Date(enrollment.end_date) : null;
          return startDate <= marchEndCapacity && (endDate === null || endDate >= marchStartCapacity);
        });
        const marchFillRate = marchEnrollments.length / classItem.max_students;
        totalFillRateMarch += marchFillRate;
        classCountMarch++;
      }
      const classCapacityApril = classCountApril > 0 ? (totalFillRateApril / classCountApril) * 100 : 0;
      const classCapacityMarch = classCountMarch > 0 ? (totalFillRateMarch / classCountMarch) * 100 : 0;
      const classCapacityChangeValue = classCapacityApril - classCapacityMarch;

      setClassCapacity(classCapacityApril);
      setClassCapacityChange(classCapacityChangeValue);

      const trends: EnrollmentTrend[] = [];
      const activeStudentsByMonth: { [month: string]: Set<string> } = {};
      for (let i = 0; i < 6; i++) {
        const monthDate = new Date(2025, 3 - i, 1);
        const monthName = monthDate.toLocaleString('default', { month: 'short' });
        const monthStart = new Date(2024, 10 + i, 1);
        const monthEnd = new Date(2024, 10 + i + 1, 0);

        const activeInMonth = new Set<string>();
        for (const enrollment of enrollments) {
          const startDate = new Date(enrollment.start_date);
          const endDate = enrollment.end_date ? new Date(enrollment.end_date) : null;
          if (startDate <= monthEnd && (endDate === null || endDate >= monthStart)) {
            activeInMonth.add(enrollment.student_id);
          }
        }
        activeStudentsByMonth[monthName] = activeInMonth;
        trends.push({ month: monthName, newStudents: 0, renewals: 0 });
      }
      trends.reverse();

      const enrollmentsByStudent = enrollments.reduce((acc, enrollment) => {
        if (!acc[enrollment.student_id]) acc[enrollment.student_id] = [];
        acc[enrollment.student_id].push(enrollment);
        return acc;
      }, {} as Record<string, EnrollmentRecord[]>);

      for (let i = 0; i < trends.length; i++) {
        const monthStart = new Date(2024, 10 + i, 1);
        const monthEnd = new Date(2024, 10 + i + 1, 0);

        for (const studentId in enrollmentsByStudent) {
          const enrols = enrollmentsByStudent[studentId];
          const firstEnrollment = enrols.reduce((earliest, current) => {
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
        if (i > 0) {
          const prevMonth = trends[i - 1].month;
          const activeInPrev = activeStudentsByMonth[prevMonth];
          const activeInCurrent = activeStudentsByMonth[trends[i].month];
          trends[i].renewals = [...activeInCurrent].filter(studentId => activeInPrev.has(studentId)).length;
        }
      }

      setEnrollmentTrends(trends);

      setLoading(false);
      const endTime = performance.now();
      console.log(`fetchData completed in ${endTime - startTime} ms`);
    };

    if (!authLoading && profile?.gym_id) {
      fetchData().catch(err => {
        console.error("Error in fetchData:", err);
        setError(`Failed to load data: ${err.message || 'Unknown error'}. Please try again.`);
        setLoading(false);
      });
    } else if (!authLoading && !profile?.gym_id) {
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
            <CardDescription>Distribution by class type</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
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
                    label={({name, percent}) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {classDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => {
                    // Check if value is a number before using toFixed
                    return typeof value === 'number' ? `${value.toFixed(1)}%` : `${value}%`;
                  }} />
                </PieChart>
              </ResponsiveContainer>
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
