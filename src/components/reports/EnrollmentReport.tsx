import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { FileChartLine, Users, Loader2, AlertCircle } from "lucide-react";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from '@/lib/utils';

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
  const { profile, loading: authLoading } = useAuth();
  const [totalActiveStudents, setTotalActiveStudents] = useState<number | null>(null);
  const [percentageChange, setPercentageChange] = useState<number | null>(null);
  const [retentionRate, setRetentionRate] = useState<number | null>(null);
  const [retentionChange, setRetentionChange] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Utility to get ISO string from UTC Date
  const toISO = (date: Date) => {
    // Always use start of day UTC
    return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())).toISOString().split("T")[0];
  };

  // Returns array: [monthStart, monthEnd]
  const monthRange = (yyyy: number, mm: number) => {
    // mm is 0-based (0 = Jan)
    const start = new Date(yyyy, mm, 1);
    const end = new Date(yyyy, mm + 1, 0);
    return [toISO(start), toISO(end)];
  };

  useEffect(() => {
    const fetchData = async () => {
      if (!profile?.gym_id) {
        setError("Unable to fetch student data. No gym associated with your account.");
        setLoading(false);
        return;
      }
      setLoading(true);

      try {
        // Set dates for current date (Apr 21, 2025)
        const currentDate = new Date("2025-04-21");
        // For the main metrics
        const { count: totalActive, error: totalActiveError } = await supabase
          .from('students')
          .select(
            `*,class_enrollments!inner(start_date,end_date)`,
            { count: 'exact', head: true }
          )
          .eq('gym_id', profile.gym_id)
          .lte('class_enrollments.start_date', toISO(currentDate))
          .or(`class_enrollments.end_date.is.null,class_enrollments.end_date.gte.${toISO(currentDate)}`);

        if (totalActiveError) throw totalActiveError;

        // Dates for current month: April 2025
        const [aprilStart, aprilEnd] = monthRange(2025, 3); // 0-based: 3 = Apr
        // Previous month: March
        const [marchStart, marchEnd] = monthRange(2025, 2); // 2 = Mar

        // Current month active students (April)
        const { count: activeApril, error: activeAprilError } = await supabase
          .from('students')
          .select(
            `*,class_enrollments!inner(start_date,end_date)`,
            { count: 'exact', head: true }
          )
          .eq('gym_id', profile.gym_id)
          .gte("created_at", aprilStart)
          .lte("created_at", aprilEnd)
          .lte('class_enrollments.start_date', toISO(currentDate))
          .or(`class_enrollments.end_date.is.null,class_enrollments.end_date.gte.${toISO(currentDate)}`);

        if (activeAprilError) throw activeAprilError;

        // Previous month active (March)
        const { count: activeMarch, error: activeMarchError } = await supabase
          .from('students')
          .select(
            `*,class_enrollments!inner(start_date,end_date)`,
            { count: 'exact', head: true }
          )
          .eq('gym_id', profile.gym_id)
          .gte("created_at", marchStart)
          .lte("created_at", marchEnd)
          .lte('class_enrollments.start_date', toISO(currentDate))
          .or(`class_enrollments.end_date.is.null,class_enrollments.end_date.gte.${toISO(currentDate)}`);

        if (activeMarchError) throw activeMarchError;

        // Calculate % change (as before)
        let percentChange = null;
        if (activeMarch && activeMarch > 0) {
          percentChange = ((activeApril - activeMarch) / activeMarch) * 100;
        }

        // ---- Retention Rate Calculation ----
        // We'll calculate retention for March 2025 (comparing Feb→Mar students)
        // and for Feb 2025 (comparing Jan→Feb)
        // Use `class_enrollments` to get student_id for overlap in each month

        // For March 2025
        const [febStart, febEnd] = monthRange(2025, 1);   // Feb
        const [marStart, marEnd] = monthRange(2025, 2);   // Mar

        // Active in February: has an enrollment overlapping any day in Feb
        const { data: febActive, error: febErr } = await supabase
          .from('class_enrollments')
          .select('student_id')
          .eq('gym_id', profile.gym_id)
          .lte('start_date', febEnd)
          .or(`end_date.is.null,end_date.gte.${febStart}`);

        if (febErr) throw febErr;

        // Active in March
        const { data: marActive, error: marErr } = await supabase
          .from('class_enrollments')
          .select('student_id')
          .eq('gym_id', profile.gym_id)
          .lte('start_date', marEnd)
          .or(`end_date.is.null,end_date.gte.${marStart}`);

        if (marErr) throw marErr;

        const febSet = new Set((febActive || []).map(e => e.student_id));
        const marSet = new Set((marActive || []).map(e => e.student_id));
        // Students retained from Feb→Mar:
        const retainedMar = Array.from(febSet).filter(id => marSet.has(id)).length;
        const retentionMar = febSet.size === 0 ? null : (retainedMar / febSet.size) * 100;

        // For Feb retention (Jan→Feb)
        const [janStart, janEnd] = monthRange(2025, 0);   // Jan

        // Active in Jan 2025
        const { data: janActive, error: janErr } = await supabase
          .from('class_enrollments')
          .select('student_id')
          .eq('gym_id', profile.gym_id)
          .lte('start_date', janEnd)
          .or(`end_date.is.null,end_date.gte.${janStart}`);

        if (janErr) throw janErr;

        const janSet = new Set((janActive || []).map(e => e.student_id));
        // Active in Feb already fetched (febSet)
        const retainedFeb = Array.from(janSet).filter(id => febSet.has(id)).length;
        const retentionFeb = janSet.size === 0 ? null : (retainedFeb / janSet.size) * 100;

        // Change in retention rate (Mar vs. Feb)
        let retentionDiff = null;
        if (retentionMar !== null && retentionFeb !== null) {
          retentionDiff = retentionMar - retentionFeb;
        }

        setTotalActiveStudents(totalActive ?? 0);
        setPercentageChange(percentChange);
        setRetentionRate(retentionMar);
        setRetentionChange(retentionDiff);
        setError(null);

      } catch (err) {
        console.error("Error fetching data:", err);
        setError("Failed to load data. Please try again.");
        setTotalActiveStudents(null);
        setPercentageChange(null);
        setRetentionRate(null);
        setRetentionChange(null);
      } finally {
        setLoading(false);
      }
    };

    if (!authLoading) {
      fetchData();
    }
  }, [profile?.gym_id, authLoading]);

  const isLoading = authLoading || loading;

  return (
    <div className="space-y-6">
      {/* Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Active Students</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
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
            {isLoading ? (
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
                <div className="text-2xl font-bold">
                  {retentionRate !== null ? retentionRate.toFixed(1) : "N/A"}%
                </div>
                {retentionChange !== null && !isNaN(retentionChange) ? (
                  <p className={cn(
                    "text-xs",
                    retentionChange >= 0 ? "text-green-600" : "text-red-600"
                  )}>
                    {retentionChange >= 0 ? '↑' : '↓'} {Math.abs(retentionChange).toFixed(1)}% vs last month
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
