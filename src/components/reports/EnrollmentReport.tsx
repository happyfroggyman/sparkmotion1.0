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

interface EnrollmentRecord {
  student_id: string;
  start_date: string;
  end_date: string | null;
}

interface ClassRecord {
  id: string;
  capacity: number;
}

interface EnrollmentTrend {
  month: string;
  newStudents: number;
  renewals: number;
}

export function EnrollmentReport() {
  const { profile, loading: authLoading } = useAuth();
  const [totalActiveStudents, setTotalActiveStudents] = useState<number | null>(null);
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
      setClassCapacityChange(0); // Always reset to 0 at the start of each run
      setPercentageChange(0);
      setRetentionRateChange(0);
      if (!profile?.gym_id) {
        setError("Unable to fetch data. No gym associated with your account.");
        setLoading(false);
        setClassCapacityChange(0);
        return;
      }

      try {
        setLoading(true);
        const currentDate = new Date('2025-04-20');

        // Fetch active students count
        const { data: activeStudents, error: activeError } = await supabase
          .from('enrollments')
          .select('student_id', { count: 'exact' })
          .eq('gym_id', profile.gym_id)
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
          .eq('gym_id', profile.gym_id)
          .lte('start_date', febEnd.toISOString())
          .or('end_date.is.null,end_date.gte.' + febStart.toISOString());

        if (febError) throw febError;

        // Get March active students
        const { data: marchStudents, error: marchError } = await supabase
          .from('enrollments')
          .select('student_id')
          .eq('gym_id', profile.gym_id)
          .lte('start_date', marchEnd.toISOString())
          .or('end_date.is.null,end_date.gte.' + marchStart.toISOString());

        if (marchError) throw marchError;

        // Get January active students
        const { data: janStudents, error: janError } = await supabase
          .from('enrollments')
          .select('student_id')
          .eq('gym_id', profile.gym_id)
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

        // Fetch all classes for the gym
        const { data, error: classesError } = await supabase
          .from('classes')
          .select('id, capacity')
          .eq('gym_id', profile.gym_id);

        if (classesError) throw classesError;

        const classes = data as ClassRecord[];

        let classCapacityApril = 0;
        let classCapacityMarch = 0;
        let classCapacityChangeValue = 0;

        if (classes.length > 0) {
          // Calculate class capacity for April 2025 (up to April 20, 2025)
          const aprilStart = new Date(2025, 3, 1); // April 1, 2025
          const aprilEnd = new Date(2025, 3, 20); // April 20, 2025

          let totalFillRateApril = 0;
          let classCountApril = 0;
          for (const classItem of classes) {
            if (!classItem.capacity || classItem.capacity <= 0) continue;
            const { count: enrollmentCount, error: enrollmentError } = await supabase
              .from('enrollments')
              .select('*', { count: 'exact', head: true })
              .eq('class_id', classItem.id)
              .lte('start_date', '2025-04-20')
              .or('end_date.is.null,end_date.gte.2025-04-01');
            if (enrollmentError) throw enrollmentError;
            const fillRate = (enrollmentCount || 0) / classItem.capacity;
            totalFillRateApril += fillRate;
            classCountApril++;
          }
          classCapacityApril = classCountApril > 0 ? (totalFillRateApril / classCountApril) * 100 : 0;

          let totalFillRateMarch = 0;
          let classCountMarchC = 0;
          for (const classItem of classes) {
            if (!classItem.capacity || classItem.capacity <= 0) continue;
            const { count: enrollmentCount, error: enrollmentError } = await supabase
              .from('enrollments')
              .select('*', { count: 'exact', head: true })
              .eq('class_id', classItem.id)
              .lte('start_date', '2025-03-31')
              .or('end_date.is.null,end_date.gte.2025-03-01');
            if (enrollmentError) throw enrollmentError;
            const fillRate = (enrollmentCount || 0) / classItem.capacity;
            totalFillRateMarch += fillRate;
            classCountMarchC++;
          }
          classCapacityMarch = classCountMarchC > 0 ? (totalFillRateMarch / classCountMarchC) * 100 : 0;
          classCapacityChangeValue = classCapacityApril - classCapacityMarch;
        } else {
          classCapacityApril = 0;
          classCapacityMarch = 0;
          classCapacityChangeValue = 0;
        }

        setClassCapacity(classCapacityApril);
        setClassCapacityChange(classCapacityChangeValue);

        // Mock data for enrollment reports
        const ENROLLMENT_DATA = [
          { month: 'Jan', newStudents: 25, renewals: 45, total: 70 },
          { month: 'Feb', newStudents: 30, renewals: 50, total: 80 },
          { month: 'Mar', newStudents: 35, renewals: 55, total: 90 },
          { month: 'Apr', newStudents: 40, renewals: 60, total: 100 },
          { month: 'May', newStudents: 45, renewals: 65, total: 110 },
          { month: 'Jun', newStudents: 50, renewals: 70, total: 120 },
        ];

        setTotalActiveStudents(totalActive);
        setPercentageChange(marchActive.size > 0 ? ((totalActive - marchActive.size) / marchActive.size) * 100 : 0);
        setRetentionRate(retentionRateMarch);
        setRetentionRateChange(retentionRateMarch - retentionRateFeb);
        setEnrollmentTrends(ENROLLMENT_DATA);
        setError(null);
      } catch (err: any) {
        setError(`Failed to load data: ${err.message || 'Unknown error'}. Please try again.`);
        setClassCapacityChange(0);
        setPercentageChange(0);
        setRetentionRateChange(0);
      } finally {
        setLoading(false);
      }
    };

    if (!authLoading) {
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
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={CLASS_DISTRIBUTION}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                    label={({name, percent}) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {CLASS_DISTRIBUTION.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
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
