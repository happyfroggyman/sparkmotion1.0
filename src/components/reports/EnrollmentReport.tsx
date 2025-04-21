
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

// Helper function to count active students from a list of enrollments
const countActiveStudents = (students, enrollments, refDate) => {
  if (!students || !students.length || !enrollments || !enrollments.length) {
    return 0;
  }
  
  // Create a Set to hold unique student IDs that have active enrollments
  const activeStudentIds = new Set();
  
  // For each enrollment, check if it's active on the reference date
  enrollments.forEach(enrollment => {
    const student = students.find(s => s.id === enrollment.student_id);
    
    if (student) {
      // Consider an enrollment active if it exists for the given date
      // (assuming no start/end dates in enrollment table means it's active)
      activeStudentIds.add(student.id);
    }
  });
  
  return activeStudentIds.size;
};

export function EnrollmentReport() {
  const { profile } = useAuth();
  const [totalActiveStudents, setTotalActiveStudents] = useState(null);
  const [currentMonthActiveCount, setCurrentMonthActiveCount] = useState(null);
  const [previousMonthActiveCount, setPreviousMonthActiveCount] = useState(null);
  const [percentageChange, setPercentageChange] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchActiveStudents = async () => {
      if (!profile?.gym_id) {
        setError("Unable to fetch student data. No gym associated with your account.");
        setLoading(false);
        return;
      }
      try {
        setLoading(true);

        // Use April 21, 2025 as "now" for consistency
        const today = new Date("2025-04-21");
        const currentDate = today.toISOString().split('T')[0];
        
        // Define date ranges for current and previous months
        const currentMonthStart = new Date(today.getFullYear(), today.getMonth(), 1);
        const currentMonthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        const prevMonthStart = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        const prevMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0);
        
        // 1. Fetch all students for the gym
        const { data: students, error: studentsError } = await supabase
          .from("students")
          .select("id, created_at")
          .eq("gym_id", profile.gym_id);

        if (studentsError) throw studentsError;
        
        // 2. Fetch all enrollments for the gym
        const { data: enrollments, error: enrollmentsError } = await supabase
          .from("enrollments")
          .select("student_id, class_id")
          .eq("gym_id", profile.gym_id);
          
        if (enrollmentsError) throw enrollmentsError;
        
        // Count total active students (those with at least one enrollment)
        const totalActive = countActiveStudents(students, enrollments, today);
        setTotalActiveStudents(totalActive);
        
        // Filter students created in current month
        const currentMonthStudents = students.filter(s => {
          const created = new Date(s.created_at);
          return created >= currentMonthStart && created <= currentMonthEnd;
        });
        
        // Count active students from current month
        const currentActive = countActiveStudents(currentMonthStudents, enrollments, today);
        setCurrentMonthActiveCount(currentActive);
        
        // Filter students created in previous month
        const prevMonthStudents = students.filter(s => {
          const created = new Date(s.created_at);
          return created >= prevMonthStart && created <= prevMonthEnd;
        });
        
        // Count active students from previous month
        const prevActive = countActiveStudents(prevMonthStudents, enrollments, today);
        setPreviousMonthActiveCount(prevActive);
        
        // Calculate percentage change
        if (prevActive > 0) {
          setPercentageChange(((currentActive - prevActive) / prevActive) * 100);
        } else {
          setPercentageChange(null); // Can't calculate percentage if previous month had 0
        }
        
        setError(null);
      } catch (err) {
        console.error("Error fetching student data:", err);
        setError("Failed to load student data. Please try again.");
        setTotalActiveStudents(null);
        setCurrentMonthActiveCount(null);
        setPreviousMonthActiveCount(null);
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
            <CardTitle className="text-sm font-medium">Total Active Students</CardTitle>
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
                {percentageChange !== null && !isNaN(percentageChange) ? (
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
                {TOP_CLASSES.map((classItem) => (
                  <TableRow key={classItem.name}>
                    <TableCell>{classItem.name}</TableCell>
                    <TableCell>{classItem.enrollment}</TableCell>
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
