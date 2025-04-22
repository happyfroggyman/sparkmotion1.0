
import { useAuth } from "@/contexts/AuthContext";
import { useEnrollmentMetrics } from "./enrollment/useEnrollmentMetrics";
import { useClassCapacity } from "@/hooks/useClassCapacity";
import { useEnrollmentTrends } from "@/hooks/useEnrollmentTrends";
import { MetricsCard } from "./enrollment/MetricsCard";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, 
  ResponsiveContainer, PieChart, Pie, Cell
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { FileChartLine, Users, Loader2 } from "lucide-react";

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
  const { profile, loading: authLoading } = useAuth();
  const { 
    totalActiveStudents,
    percentageChange,
    retentionRate,
    retentionRateChange,
    loading: metricsLoading,
    error: metricsError
  } = useEnrollmentMetrics(profile?.gym_id);
  const { 
    capacity: classCapacity,
    percentageChange: classCapacityChange,
    loading: capacityLoading,
    error: capacityError
  } = useClassCapacity(profile?.gym_id, new Date('2025-04-20'));
  const {
    data: enrollmentTrends,
    loading: trendsLoading,
    error: trendsError
  } = useEnrollmentTrends(profile?.gym_id);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MetricsCard
          title="Total Active Students"
          value={totalActiveStudents}
          loading={authLoading || metricsLoading}
          error={metricsError}
          changeValue={percentageChange}
        />
        <MetricsCard
          title="Retention Rate"
          value={retentionRate}
          loading={authLoading || metricsLoading}
          error={metricsError}
          changeValue={retentionRateChange}
          format={(v) => `${v.toFixed(1)}%`}
        />
        <MetricsCard
          title="Class Capacity"
          value={classCapacity}
          loading={authLoading || capacityLoading}
          error={capacityError}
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
          {trendsLoading ? (
            <div className="h-80 flex items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : trendsError ? (
            <div className="h-80 flex items-center justify-center text-destructive">
              Failed to load enrollment trends
            </div>
          ) : (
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
          )}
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
