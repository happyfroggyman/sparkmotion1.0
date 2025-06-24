
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  LineChart,
  Line,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { GraduationCap, FileChartLine } from "lucide-react";

// Mock data for performance reports
const STUDENT_PROGRESS_DATA = [
  { month: 'Jan', beginners: 25, intermediate: 30, advanced: 15 },
  { month: 'Feb', beginners: 20, intermediate: 35, advanced: 20 },
  { month: 'Mar', beginners: 15, intermediate: 35, advanced: 25 },
  { month: 'Apr', beginners: 12, intermediate: 30, advanced: 35 },
  { month: 'May', beginners: 10, intermediate: 25, advanced: 40 },
  { month: 'Jun', beginners: 8, intermediate: 22, advanced: 45 },
];

const INSTRUCTOR_RATINGS = [
  { name: 'Sarah Johnson', subject: 'Yoga', rating: 4.8, classes: 24, students: 216 },
  { name: 'Mike Peterson', subject: 'Cardio', rating: 4.7, classes: 22, students: 198 },
  { name: 'David Miller', subject: 'Strength', rating: 4.9, classes: 20, students: 180 },
  { name: 'Emma Wilson', subject: 'Dance', rating: 4.6, classes: 18, students: 162 },
  { name: 'Robert Chen', subject: 'Martial Arts', rating: 4.7, classes: 15, students: 135 },
];

const SKILL_METRICS = [
  { subject: 'Technique', A: 90, B: 75, fullMark: 100 },
  { subject: 'Strength', A: 85, B: 80, fullMark: 100 },
  { subject: 'Flexibility', A: 95, B: 65, fullMark: 100 },
  { subject: 'Endurance', A: 80, B: 85, fullMark: 100 },
  { subject: 'Focus', A: 88, B: 82, fullMark: 100 },
  { subject: 'Teamwork', A: 92, B: 78, fullMark: 100 },
];

export function PerformanceReport() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Average Student Satisfaction</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">4.7/5.0</div>
            <p className="text-xs text-green-600">↑ 0.2 vs last month</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Instructor Rating</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">4.8/5.0</div>
            <p className="text-xs text-green-600">↑ 0.1 vs last month</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Class Completion Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">94%</div>
            <p className="text-xs text-green-600">↑ 2% vs last month</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Student Progress Level</CardTitle>
          <CardDescription>Student progression by skill level</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={STUDENT_PROGRESS_DATA}
                margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="beginners" name="Beginners" fill="#ffc658" />
                <Bar dataKey="intermediate" name="Intermediate" fill="#82ca9d" />
                <Bar dataKey="advanced" name="Advanced" fill="#8884d8" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
        <CardFooter className="flex justify-between text-sm text-muted-foreground">
          <span>Updated weekly</span>
          <span className="flex items-center">
            <FileChartLine className="mr-1 h-4 w-4" />
            Last updated: Yesterday
          </span>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Student Skill Metrics</CardTitle>
          <CardDescription>Current vs Target Skills</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="80%" data={SKILL_METRICS}>
                <PolarGrid />
                <PolarAngleAxis dataKey="subject" />
                <PolarRadiusAxis domain={[0, 100]} />
                <Radar name="Current Level" dataKey="A" stroke="#8884d8" fill="#8884d8" fillOpacity={0.6} />
                <Radar name="3 Months Ago" dataKey="B" stroke="#82ca9d" fill="#82ca9d" fillOpacity={0.6} />
                <Legend />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Milestone Progress</CardTitle>
          <CardDescription>Key performance indicators</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-medium">Strength Program Completion</span>
              <span className="text-sm font-medium">75%</span>
            </div>
            <Progress value={75} className="h-2 bg-blue-100">
              <div className="h-full bg-blue-500 transition-all" style={{ width: '75%' }} />
            </Progress>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-medium">Flexibility Targets</span>
              <span className="text-sm font-medium">82%</span>
            </div>
            <Progress value={82} className="h-2 bg-green-100">
              <div className="h-full bg-green-500 transition-all" style={{ width: '82%' }} />
            </Progress>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-medium">Advanced Techniques</span>
              <span className="text-sm font-medium">60%</span>
            </div>
            <Progress value={60} className="h-2 bg-purple-100">
              <div className="h-full bg-purple-500 transition-all" style={{ width: '60%' }} />
            </Progress>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-medium">Attendance Goals</span>
              <span className="text-sm font-medium">90%</span>
            </div>
            <Progress value={90} className="h-2 bg-amber-100">
              <div className="h-full bg-amber-500 transition-all" style={{ width: '90%' }} />
            </Progress>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
