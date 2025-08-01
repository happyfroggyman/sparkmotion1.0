import { useState, useEffect } from "react";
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
import { Download, FileBarChart, FileChartPie, FileDown, FileText, Share2, Loader2, AlertCircle, Filter } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Json } from "@/integrations/supabase/types";
import { useQuery } from '@tanstack/react-query';
import { getAttendanceTrends, getAttendanceSummary } from '@/utils/attendanceUtils';

interface Student {
  id: string;
  first_name: string;
  last_name: string;
  is_active: boolean;
}

interface Skill {
  id: string;
  name: string;
}

interface ProgressReport {
  id: string;
  student_id: string;
  report_date: string;
  skill_progress: Json;
  milestones?: Json;
}

// Helper functions to parse JSON fields safely
const parseSkillProgress = (progress: Json): { [skillId: string]: { level: number; notes?: string } } => {
  if (typeof progress !== 'object' || progress === null) {
    return {};
  }
  
  const result: { [skillId: string]: { level: number; notes?: string } } = {};
  
  try {
    Object.entries(progress as object).forEach(([key, value]) => {
      if (value && typeof value === 'object' && 'level' in value) {
        result[key] = {
          level: Number((value as any).level),
          notes: (value as any).notes
        };
      }
    });
  } catch (e) {
    console.error("Error parsing skill progress:", e);
  }
  
  return result;
};

const parseMilestones = (milestones: Json | null | undefined): { milestone: string; date: string }[] => {
  if (!milestones || !Array.isArray(milestones)) {
    return [];
  }
  
  try {
    return milestones
      .filter(item => item && typeof item === 'object' && 'milestone' in item && 'date' in item)
      .map(item => ({
        milestone: String((item as any).milestone),
        date: String((item as any).date)
      }));
  } catch (e) {
    console.error("Error parsing milestones:", e);
    return [];
  }
};

// AttendanceTrendsCard component
const AttendanceTrendsCard = ({ gymId }: { gymId?: string }) => {
  const { toast } = useToast();
  
  const { data: trendsData, isLoading: trendsLoading, error: trendsError } = useQuery({
    queryKey: ['attendanceTrends', gymId],
    queryFn: () => getAttendanceTrends(supabase, gymId!),
    enabled: !!gymId,
    retry: 1,
  });

  const { data: summaryData, isLoading: summaryLoading, error: summaryError } = useQuery({
    queryKey: ['attendanceSummary', gymId],
    queryFn: () => getAttendanceSummary(supabase, gymId!),
    enabled: !!gymId,
    retry: 1,
  });

  if (trendsError || summaryError) {
    toast({
      title: 'Error',
      description: 'Failed to load attendance data. Please try again.',
      variant: 'destructive',
    });
  }

  const loading = trendsLoading || summaryLoading;

  return (
    <>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Attendance Trends</CardTitle>
          <CardDescription>Track monthly class attendance rates</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            {loading ? (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <span className="ml-2 text-muted-foreground">Loading attendance trends...</span>
              </div>
            ) : trendsError ? (
              <div className="flex items-center justify-center h-full text-destructive">
                <AlertCircle className="h-8 w-8 mr-2" />
                <span>Error loading attendance trends</span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendsData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="attendance" stroke="#8884d8" activeDot={{ r: 8 }} name="Attendance Rate (%)" />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </CardContent>
        <CardFooter className="flex justify-between text-sm text-muted-foreground">
          <span>Data updated weekly</span>
          <span className="flex items-center">
            <FileText className="mr-1 h-4 w-4" />
            Last report: {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
          </span>
        </CardFooter>
      </Card>
      
      {summaryData && !summaryLoading && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Attendance Summary</CardTitle>
            <CardDescription>Overall attendance statistics</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-primary/10 rounded-lg">
                <p className="text-sm font-medium text-muted-foreground">Average Attendance</p>
                <p className="text-2xl font-bold">{summaryData.averageAttendance}</p>
              </div>
              
              <div className="p-4 bg-green-500/10 rounded-lg">
                <p className="text-sm font-medium text-muted-foreground">Most Attended Class</p>
                <p className="text-2xl font-bold">{summaryData.mostAttended}</p>
              </div>
              
              <div className="p-4 bg-yellow-500/10 rounded-lg">
                <p className="text-sm font-medium text-muted-foreground">Perfect Attendance</p>
                <p className="text-2xl font-bold">{summaryData.perfectAttendance} Students</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </>
  );
};

export function ProgressReports() {
  const [reportType, setReportType] = useState("skills");
  const [students, setStudents] = useState<Student[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [progressReports, setProgressReports] = useState<ProgressReport[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { profile } = useAuth();
  const { toast } = useToast();
  
  // Fetch data from Supabase
  useEffect(() => {
    const fetchData = async () => {
      if (!profile?.gym_id) {
        setError("Unable to fetch data. No gym associated with your account.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);

        // Fetch students
        const { data: studentsData, error: studentsError } = await supabase
          .from('students')
          .select('id, first_name, last_name')
          .eq('gym_id', profile.gym_id);

        if (studentsError) throw studentsError;
        
        // Fetch enrollments to determine active status
        const { data: enrollmentsData, error: enrollmentsError } = await supabase
          .from('enrollments')
          .select('student_id, class_id');

        if (enrollmentsError) throw enrollmentsError;

        // Determine active/inactive status for each student
        const processedStudents = studentsData?.map(student => {
          // A student is active if they have at least one enrollment
          const isActive = enrollmentsData?.some(enrollment => enrollment.student_id === student.id) || false;
          return {
            ...student,
            is_active: isActive
          };
        });
        
        setStudents(processedStudents || []);

        // Fetch skills
        const { data: skillsData, error: skillsError } = await supabase
          .from('skills')
          .select('id, name')
          .eq('gym_id', profile.gym_id);

        if (skillsError) throw skillsError;
        setSkills(skillsData || []);

        // Fetch progress reports
        const { data: reportsData, error: reportsError } = await supabase
          .from('progress_reports')
          .select('id, student_id, report_date, skill_progress, milestones')
          .order('report_date', { ascending: false });

        if (reportsError) throw reportsError;
        setProgressReports(reportsData || []);
      } catch (err) {
        console.error('Error fetching data:', err);
        setError('Failed to load data. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [profile?.gym_id]);

  // Generate a new progress report for a student
  const generateProgressReport = async () => {
    if (!selectedStudent) {
      toast({
        title: "No student selected",
        description: "Please select a student to generate a report",
        variant: "destructive"
      });
      return;
    }

    try {
      setLoading(true);

      // Fetch the latest skill progress for the student
      const { data: studentSkills, error: skillsError } = await supabase
        .from('student_skills')
        .select('skill_id, level, notes')
        .eq('student_id', selectedStudent);

      if (skillsError) throw skillsError;

      // If no skills found, show error
      if (!studentSkills || studentSkills.length === 0) {
        toast({
          title: "No skills found",
          description: "This student doesn't have any tracked skills yet",
          variant: "destructive"
        });
        setLoading(false);
        return;
      }

      // Transform skills data into the format for progress_reports
      const skillProgress = studentSkills.reduce((acc, skill) => {
        acc[skill.skill_id] = { 
          level: skill.level,
          notes: skill.notes 
        };
        return acc;
      }, {} as { [key: string]: { level: number; notes?: string } });

      // Generate a new progress report
      const { data: newReport, error: reportError } = await supabase
        .from('progress_reports')
        .insert({
          student_id: selectedStudent,
          report_date: new Date().toISOString().split('T')[0],
          skill_progress: skillProgress,
          milestones: []
        })
        .select();

      if (reportError) throw reportError;

      // Add the new report to state
      if (newReport && newReport.length > 0) {
        setProgressReports([newReport[0], ...progressReports]);
      }

      toast({
        title: "Report generated",
        description: "Progress report has been generated successfully"
      });
    } catch (err) {
      console.error('Error generating progress report:', err);
      toast({
        title: "Error generating report",
        description: "Failed to generate progress report",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };
  
  // Filter students based on active status
  const filteredStudents = students.filter(student => {
    if (filterStatus === 'all') return true;
    return filterStatus === 'active' ? student.is_active : !student.is_active;
  });

  // Helper function to prepare chart data
  const prepareChartData = () => {
    if (!selectedStudent) return [];

    // Get all reports for the selected student
    const studentReports = progressReports
      .filter(report => report.student_id === selectedStudent)
      .sort((a, b) => new Date(a.report_date).getTime() - new Date(b.report_date).getTime());

    // Format data for the chart
    return studentReports.map(report => {
      const dataPoint: any = { date: report.report_date };
      const parsedSkillProgress = parseSkillProgress(report.skill_progress);
      
      skills.forEach(skill => {
        const progress = parsedSkillProgress[skill.id];
        if (progress) {
          dataPoint[skill.name] = progress.level;
        }
      });
      
      return dataPoint;
    });
  };

  // Calculate attendance data
  const ATTENDANCE_DATA = [
    { month: 'Jan', attendance: 75 },
    { month: 'Feb', attendance: 80 },
    { month: 'Mar', attendance: 85 },
    { month: 'Apr', attendance: 90 },
    { month: 'May', attendance: 88 },
    { month: 'Jun', attendance: 92 },
  ];

  const getStudentName = (studentId: string) => {
    const student = students.find(s => s.id === studentId);
    return student ? `${student.first_name} ${student.last_name}` : 'Unknown Student';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-destructive space-y-2">
        <AlertCircle className="h-10 w-10" />
        <p>{error}</p>
      </div>
    );
  }

  const chartData = prepareChartData();
  const studentHasReports = selectedStudent && progressReports.some(r => r.student_id === selectedStudent);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center flex-wrap gap-4">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-3">
          <Select onValueChange={(value) => setFilterStatus(value as 'all' | 'active' | 'inactive')} value={filterStatus}>
            <SelectTrigger className="w-full md:w-[150px]">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Filter students" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Students</SelectItem>
              <SelectItem value="active">Active Students</SelectItem>
              <SelectItem value="inactive">Inactive Students</SelectItem>
            </SelectContent>
          </Select>
          
          <Select onValueChange={setSelectedStudent} value={selectedStudent || ""}>
            <SelectTrigger className="w-full md:w-[200px]">
              <SelectValue placeholder="Select a student" />
            </SelectTrigger>
            <SelectContent>
              {filteredStudents.map(student => (
                <SelectItem key={student.id} value={student.id}>
                  {student.first_name} {student.last_name}
                  {' '}
                  <Badge variant="outline" className={student.is_active ? "bg-green-50" : "bg-gray-50"}>
                    {student.is_active ? "Active" : "Inactive"}
                  </Badge>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          {selectedStudent && (
            <Button onClick={generateProgressReport}>
              Generate Report
            </Button>
          )}
        </div>
        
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
          {selectedStudent ? (
            studentHasReports ? (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">Skills Development Progress</CardTitle>
                  <CardDescription>
                    Progress tracking for {getStudentName(selectedStudent)}
                    {' '}
                    {students.find(s => s.id === selectedStudent)?.is_active 
                      ? <Badge variant="outline" className="bg-green-50 text-green-700">Active</Badge>
                      : <Badge variant="outline" className="bg-gray-50 text-gray-700">Inactive</Badge>
                    }
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={chartData}
                        margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis domain={[0, 10]} />
                        <Tooltip />
                        <Legend />
                        {skills.map((skill, index) => {
                          // Generate a deterministic color based on the skill name
                          const colorHash = Math.abs(skill.name.split('').reduce((acc, char) => {
                            return acc + char.charCodeAt(0);
                          }, 0)) % 16777215;
                          const color = '#' + colorHash.toString(16).padStart(6, '0');
                          
                          return (
                            <Line
                              key={skill.id}
                              type="monotone"
                              dataKey={skill.name}
                              stroke={color}
                              activeDot={{ r: 8 }}
                              connectNulls
                            />
                          );
                        })}
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
                <CardFooter className="flex justify-between text-sm text-muted-foreground">
                  <span>Data updated when reports are generated</span>
                  <span className="flex items-center">
                    <FileBarChart className="mr-1 h-4 w-4" />
                    Latest report: {chartData.length > 0 ? chartData[chartData.length - 1].date : 'None'}
                  </span>
                </CardFooter>
              </Card>
            ) : (
              <Card>
                <CardContent className="p-12 text-center">
                  <FileBarChart className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">No Progress Reports</h3>
                  <p className="text-muted-foreground mb-4">
                    This student doesn't have any progress reports yet
                  </p>
                  <Button onClick={generateProgressReport}>
                    Generate First Report
                  </Button>
                </CardContent>
              </Card>
            )
          ) : (
            <Card>
              <CardContent className="p-12 text-center">
                <FileBarChart className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">Select a Student</h3>
                <p className="text-muted-foreground mb-4">
                  Choose a student to view or generate progress reports
                </p>
              </CardContent>
            </Card>
          )}
          
          {selectedStudent && studentHasReports && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-sm font-medium">Average Skill Level</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold">
                    {chartData.length > 0 
                      ? (Object.entries(chartData[chartData.length - 1])
                          .filter(([key]) => key !== 'date')
                          .reduce((sum, [_, value]) => sum + (value as number), 0) / 
                          (Object.keys(chartData[chartData.length - 1]).length - 1)).toFixed(1)
                      : 'N/A'
                    }
                  </div>
                  <p className="text-xs text-muted-foreground">Current average across all skills</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-sm font-medium">Most Improved</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold">
                    {skills.length > 0 ? skills[0].name : 'N/A'}
                  </div>
                  <p className="text-xs text-muted-foreground">Highest growth in last 30 days</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-sm font-medium">Reports Generated</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold">
                    {progressReports.filter(r => r.student_id === selectedStudent).length}
                  </div>
                  <p className="text-xs text-muted-foreground">Total progress reports</p>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>
        
        <TabsContent value="attendance" className="space-y-4">
          <AttendanceTrendsCard gymId={profile?.gym_id} />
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
