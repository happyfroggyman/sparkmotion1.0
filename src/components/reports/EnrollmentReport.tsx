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
  Cell 
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { FileChartLine, Users, Loader2, AlertCircle } from "lucide-react";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from '@/lib/utils';

// Mock data for enrollment reports
const ENROLLMENT_DATA = [
  { month: 'Jan', newStudents: 25, renewals: 45, total: 70 },
  { month: 'Feb', newStudents: 30, renewals: 50, total: 80 },
  { month: 'Mar', newStudents: 35, renewals: 55, total: 90 },
  { month: 'Apr', newStudents: 40, renewals: 60, total: 100 },
  { month: 'May', newStudents: 45, renewals: 65, total: 110 },
  { month: 'Jun', newStudents: 50, renewals: 70, total: 120 },
];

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

export function EnrollmentReport() {
  const { profile } = useAuth();
  const [totalActiveStudents, setTotalActiveStudents] = useState<number | null>(null);
  const [currentMonthActive, setCurrentMonthActive] = useState<number | null>(null);
  const [previousMonthActive, setPreviousMonthActive] = useState<number | null>(null);
  const [percentageChange, setPercentageChange] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchActiveStudents = async () => {
      if (!profile?.gym_id) {
        setError("Unable to fetch student data. No gym associated with your account.");
        setLoading(false);
        return;
      }
      try {
        setLoading(true);

        // Active student = 1+ class_enrollments where today's date is between start_date and end_date (or end_date is null)
        const today = new Date("2025-04-21"); // Use current day for consistent reporting (or new Date() if "now")
        const yyyy = today.getFullYear();
        const mm = today.getMonth(); // 0-indexed
        // Current month: April 2025
        const currentMonthStart = new Date(yyyy, mm, 1);
        const currentMonthEnd = new Date(yyyy, mm + 1, 0);
        // Previous month: March 2025
        const prevMonthStart = new Date(yyyy, mm - 1, 1);
        const prevMonthEnd = new Date(yyyy, mm, 0);
        // YYYY-MM-DD versions
        const isoToday = today.toISOString().slice(0, 10);
        const isoCurrentMonthStart = currentMonthStart.toISOString().slice(0, 10);
        const isoCurrentMonthEnd = currentMonthEnd.toISOString().slice(0, 10);
        const isoPrevMonthStart = prevMonthStart.toISOString().slice(0, 10);
        const isoPrevMonthEnd = prevMonthEnd.toISOString().slice(0, 10);

        // 1. Total active as of today
        const { data: activeStudentsAll, error: activeError } = await supabase
          .from("students")
          .select(
            "id, class_enrollments!inner(start_date, end_date)"
          )
          .eq("gym_id", profile.gym_id)
          .lte("class_enrollments.start_date", isoToday)
          .or(`class_enrollments.end_date.is.null,class_enrollments.end_date.gte.${isoToday}`);

        if (activeError) throw activeError;
        // Only unique students
        const uniqueActive = activeStudentsAll ? Array.from(new Set(activeStudentsAll.map(s => s.id))).length : 0;
        setTotalActiveStudents(uniqueActive);

        // 2. Current month: Students who were created during current month AND had an active enrollment as of today
        const { data: cmActiveStudents, error: cmActiveError } = await supabase
          .from("students")
          .select(
            "id, created_at, class_enrollments!inner(start_date, end_date)"
          )
          .eq("gym_id", profile.gym_id)
          .gte("created_at", isoCurrentMonthStart)
          .lte("created_at", isoCurrentMonthEnd)
          .lte("class_enrollments.start_date", isoToday)
          .or(`class_enrollments.end_date.is.null,class_enrollments.end_date.gte.${isoToday}`);

        if (cmActiveError) throw cmActiveError;
        const uniqueCurrentMonthActive = cmActiveStudents ? Array.from(new Set(cmActiveStudents.map(s => s.id))).length : 0;
        setCurrentMonthActive(uniqueCurrentMonthActive);

        // 3. Previous month: Students created in previous month AND had an active enrollment as of today
        const { data: pmActiveStudents, error: pmActiveError } = await supabase
          .from("students")
          .select(
            "id, created_at, class_enrollments!inner(start_date, end_date)"
          )
          .eq("gym_id", profile.gym_id)
          .gte("created_at", isoPrevMonthStart)
          .lte("created_at", isoPrevMonthEnd)
          .lte("class_enrollments.start_date", isoToday)
          .or(`class_enrollments.end_date.is.null,class_enrollments.end_date.gte.${isoToday}`);

        if (pmActiveError) throw pmActiveError;
        const uniquePrevMonthActive = pmActiveStudents ? Array.from(new Set(pmActiveStudents.map(s => s.id))).length : 0;
        setPreviousMonthActive(uniquePrevMonthActive);

        // Percentage change
        if (uniquePrevMonthActive > 0) {
          setPercentageChange(
            ((uniqueCurrentMonthActive - uniquePrevMonthActive) / uniquePrevMonthActive) * 100
          );
        } else {
          setPercentageChange(null);
        }
        setError(null);
      } catch (err) {
        console.error("Error fetching student data:", err);
        setError("Failed to load student data. Please try again.");
        setTotalActiveStudents(null);
        setCurrentMonthActive(null);
        setPreviousMonthActive(null);
        setPercentageChange(null);
      } finally {
        setLoading(false);
      }
    };

    fetchActiveStudents();
  }, [profile?.gym_id]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Students</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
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
                {percentageChange !== null ? (
                  <p className={cn(
                    "text-xs",
                    percentageChange >= 0 ? "text-green-600" : "text-red-600"
                  )}>
                    {percentageChange >= 0 ? '↑' : '↓'} {Math.abs(percentageChange).toFixed(1)}% vs last month
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">N/A vs last month</p>
                )}
              </>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Retention Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">87%</div>
            <p className="text-xs text-green-600">↑ 3% vs last month</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Class Capacity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">78%</div>
            <p className="text-xs text-green-600">↑ 5% vs last month</p>
          </CardContent>
        </Card>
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
                data={ENROLLMENT_DATA}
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Class Distribution (Pie Chart) */}
        <Card>
          <CardHeader>
            <CardTitle>Class Distribution</CardTitle>
            <CardDescription>Distribution of students across class types</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64 flex-oi`set`">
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
                  <TableHead>Class Name</TableHead>
                  <TableHead>Students Enrolled</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topClassesData.map((classItem) => (
                  <TableRow key={classItem.name}>
                    <TableCell>{classItem.name}</TableCell>
                    <TableCell>{classItem.students}</TableCell>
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
