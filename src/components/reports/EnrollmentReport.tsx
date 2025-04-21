import { useAuth } from "@/contexts/AuthContext";
import { useEnrollmentMetrics } from "./enrollment/useEnrollmentMetrics";
import { useClassCapacity } from "@/hooks/useClassCapacity";
import { MetricsCard } from "./enrollment/MetricsCard";

export function EnrollmentReport() {
  const { profile, loading: authLoading } = useAuth();
  const currentDate = new Date('2025-04-20');
  const classCapacityData = useClassCapacity(profile?.gym_id, currentDate);
  const {
    totalActiveStudents,
    percentageChange,
    retentionRate,
    retentionRateChange,
    loading: metricsLoading,
    error: metricsError
  } = useEnrollmentMetrics(profile?.gym_id);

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
          value={classCapacityData.capacity}
          loading={authLoading || classCapacityData.loading}
          error={classCapacityData.error}
          changeValue={classCapacityData.percentageChange}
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
