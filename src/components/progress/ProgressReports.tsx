
import { useState } from "react";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line,
  Legend
} from "recharts";
import { Button } from "@/components/ui/button";
import { Download, FileBarChart, FileChartPie, FileDown, FileText, Share2 } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// Mock data for progress reports
const SKILL_PROGRESS_DATA = [
  { month: 'Jan', strength: 30, flexibility: 40, endurance: 20 },
  { month: 'Feb', strength: 35, flexibility: 45, endurance: 25 },
  { month: 'Mar', strength: 40, flexibility: 50, endurance: 35 },
  { month: 'Apr', strength: 45, flexibility: 55, endurance: 40 },
  { month: 'May', strength: 50, flexibility: 60, endurance: 45 },
  { month: 'Jun', strength: 60, flexibility: 65, endurance: 50 },
];

const ATTENDANCE_DATA = [
  { month: 'Jan', attendance: 75 },
  { month: 'Feb', attendance: 80 },
  { month: 'Mar', attendance: 85 },
  { month: 'Apr', attendance: 90 },
  { month: 'May', attendance: 88 },
  { month: 'Jun', attendance: 92 },
];

export function ProgressReports() {
  const [reportType, setReportType] = useState("skills");
  
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium">Student Progress Reports</h3>
        
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            <Share2 className="mr-2 h-4 w-4" />
            Share
          </Button>
          <Button variant="outline" size="sm">
            <Download className="mr-2 h-4 w-4" />
            Export
          </Button>
        </div>
      </div>
      
      <Tabs defaultValue="skills" value={reportType} onValueChange={setReportType}>
        <TabsList className="w-full grid grid-cols-2 mb-6">
          <TabsTrigger value="skills">Skills Progress</TabsTrigger>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
        </TabsList>
        
        <TabsContent value="skills" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Skills Development Progress</CardTitle>
              <CardDescription>Track progress across different skill categories</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={SKILL_PROGRESS_DATA}
                    margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="strength" fill="#8884d8" name="Strength" />
                    <Bar dataKey="flexibility" fill="#82ca9d" name="Flexibility" />
                    <Bar dataKey="endurance" fill="#ffc658" name="Endurance" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
            <CardFooter className="flex justify-between text-sm text-muted-foreground">
              <span>Data updated weekly</span>
              <span className="flex items-center">
                <FileBarChart className="mr-1 h-4 w-4" />
                Last report: June 15, 2023
              </span>
            </CardFooter>
          </Card>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-sm font-medium">Strength</CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="text-2xl font-bold">+30%</div>
                <p className="text-xs text-muted-foreground">Improvement in 6 months</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-sm font-medium">Flexibility</CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="text-2xl font-bold">+25%</div>
                <p className="text-xs text-muted-foreground">Improvement in 6 months</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-sm font-medium">Endurance</CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="text-2xl font-bold">+30%</div>
                <p className="text-xs text-muted-foreground">Improvement in 6 months</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        
        <TabsContent value="attendance" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Attendance Trends</CardTitle>
              <CardDescription>Track monthly class attendance rates</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={ATTENDANCE_DATA}
                    margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line 
                      type="monotone" 
                      dataKey="attendance" 
                      stroke="#8884d8" 
                      activeDot={{ r: 8 }} 
                      name="Attendance Rate (%)"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
            <CardFooter className="flex justify-between text-sm text-muted-foreground">
              <span>Data updated weekly</span>
              <span className="flex items-center">
                <FileText className="mr-1 h-4 w-4" />
                Last report: June 15, 2023
              </span>
            </CardFooter>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Attendance Summary</CardTitle>
              <CardDescription>Overall attendance statistics</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 bg-primary/10 rounded-lg">
                  <p className="text-sm font-medium text-muted-foreground">Average Attendance</p>
                  <p className="text-2xl font-bold">85%</p>
                </div>
                
                <div className="p-4 bg-green-500/10 rounded-lg">
                  <p className="text-sm font-medium text-muted-foreground">Most Attended Class</p>
                  <p className="text-2xl font-bold">Yoga</p>
                </div>
                
                <div className="p-4 bg-yellow-500/10 rounded-lg">
                  <p className="text-sm font-medium text-muted-foreground">Perfect Attendance</p>
                  <p className="text-2xl font-bold">12 Students</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      
      <div className="border rounded-lg p-4 bg-muted/30">
        <h4 className="font-medium mb-2 flex items-center">
          <FileDown className="mr-2 h-4 w-4" />
          Available Reports
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Button variant="outline" className="justify-start">
            <FileBarChart className="mr-2 h-4 w-4" />
            Monthly Progress Report
          </Button>
          <Button variant="outline" className="justify-start">
            <FileChartPie className="mr-2 h-4 w-4" />
            Skills Assessment Summary
          </Button>
          <Button variant="outline" className="justify-start">
            <FileText className="mr-2 h-4 w-4" />
            Attendance Analysis
          </Button>
        </div>
      </div>
    </div>
  );
}
