
import React, { ReactNode, useState, useEffect } from 'react';
import { StatCard } from '@/components/dashboard/StatCard';
import { QuickActions } from '@/components/dashboard/QuickActions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Users, Calendar, CreditCard, TrendingUp, FileChartLine } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { useAuth } from '@/contexts/AuthContext';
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
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

// Define the widget interface
export interface WidgetDefinition {
  id: string;
  name: string;
  description: string;
  component: ReactNode;
  defaultWidth: 'full' | 'half' | 'third';
}

// Widget components - Original widgets
export const StatsWidget = () => {
  const { profile } = useAuth();
  const [totalStudents, setTotalStudents] = useState<number | null>(null);
  const [classesThisWeek, setClassesThisWeek] = useState<number | null>(null);
  const [monthlyRevenue, setMonthlyRevenue] = useState<number | null>(null);
  const [newEnrollments, setNewEnrollments] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    const fetchData = async () => {
      if (!profile?.gym_id) return;
      
      try {
        setLoading(true);
        
        // Fetch total students
        const { count: studentCount, error: studentError } = await supabase
          .from('students')
          .select('*', { count: 'exact', head: true })
          .eq('gym_id', profile.gym_id);
          
        if (studentError) throw studentError;
        
        // Fetch classes for this week
        const today = new Date();
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - today.getDay());
        const endOfWeek = new Date(today);
        endOfWeek.setDate(startOfWeek.getDate() + 6);
        
        const { count: classCount, error: classError } = await supabase
          .from('classes')
          .select('*', { count: 'exact', head: true })
          .eq('gym_id', profile.gym_id)
          .gte('date', startOfWeek.toISOString().split('T')[0])
          .lte('date', endOfWeek.toISOString().split('T')[0]);
          
        if (classError) throw classError;
        
        // Fetch new enrollments for this month
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        
        const { count: enrollmentCount, error: enrollmentError } = await supabase
          .from('enrollments')
          .select('*', { count: 'exact', head: true })
          .eq('gym_id', profile.gym_id)
          .gte('start_date', startOfMonth.toISOString().split('T')[0]);
          
        if (enrollmentError) throw enrollmentError;
        
        // Set state with fetched data
        setTotalStudents(studentCount || 0);
        setClassesThisWeek(classCount || 0);
        setMonthlyRevenue(28459); // Mock data for now
        setNewEnrollments(enrollmentCount || 0);
      } catch (error) {
        console.error('Error fetching dashboard stats:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, [profile?.gym_id]);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard 
        title="Total Students" 
        value={loading ? "..." : `${totalStudents || 0}`} 
        icon={<Users className="h-4 w-4" />} 
        trend={{ value: "12%", isPositive: true }}
      />
      <StatCard 
        title="Classes This Week" 
        value={loading ? "..." : `${classesThisWeek || 0}`} 
        icon={<Calendar className="h-4 w-4" />} 
      />
      <StatCard 
        title="Monthly Revenue" 
        value={loading ? "..." : `$${monthlyRevenue?.toLocaleString() || 0}`} 
        icon={<CreditCard className="h-4 w-4" />} 
        trend={{ value: "8%", isPositive: true }}
      />
      <StatCard 
        title="New Enrollments" 
        value={loading ? "..." : `${newEnrollments || 0}`} 
        icon={<TrendingUp className="h-4 w-4" />} 
        variant="colored"
      />
    </div>
  );
};

export const QuickActionsWidget = () => (
  <QuickActions />
);

export const StaffInvitationCodeWidget = () => {
  const { profile, gymData } = useAuth();
  const [staffCode, setStaffCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    const fetchStaffCode = async () => {
      if (!profile?.gym_id) {
        setLoading(false);
        return;
      }
      
      try {
        const { data, error } = await supabase
          .from('gyms')
          .select('signup_code')
          .eq('id', profile.gym_id)
          .single();
          
        if (error) {
          console.error('Error fetching staff invitation code:', error);
        } else {
          setStaffCode(data?.signup_code || null);
        }
      } catch (error) {
        console.error('Error in fetchStaffCode:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchStaffCode();
  }, [profile?.gym_id]);
  
  const copyStaffCode = () => {
    if (staffCode) {
      navigator.clipboard.writeText(staffCode);
    }
  };

  if (loading) {
    return (
      <Card className="mb-0 bg-muted/50 border-dashed">
        <CardContent className="pt-6">
          <div className="animate-pulse">
            <div className="h-4 bg-muted rounded w-1/2 mb-2"></div>
            <div className="h-3 bg-muted rounded w-3/4"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="mb-0 bg-muted/50 border-dashed">
      <CardContent className="pt-6">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <h3 className="text-lg font-medium">Staff Invitation Code</h3>
            <p className="text-sm text-muted-foreground">
              Share this code with your staff members so they can join your gym
            </p>
          </div>
          <div className="flex items-center gap-2">
            <code className="px-4 py-2 bg-background rounded-md font-mono text-lg">
              {staffCode || '------'}
            </code>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={copyStaffCode}
              disabled={!staffCode}
            >
              Copy
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export const ParentSignupLinkWidget = () => {
  const { profile, gymData } = useAuth();
  
  const copySignupLink = (signupLink: string) => {
    navigator.clipboard.writeText(signupLink);
  };

  const signupLink = gymData?.parent_signup_code ? 
    `${window.location.origin}/parent-signup/${gymData.parent_signup_code}` : 
    '---';

  return (
    <Card>
      <CardHeader>
        <CardTitle>Parent Signup Link</CardTitle>
        <CardDescription>Share this link and QR code with parents to sign up for your gym</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="border p-4 rounded-lg">
          <h3 className="text-lg font-medium mb-2">{gymData?.name || 'Your Gym'}</h3>
          {gymData?.parent_signup_code ? (
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <p className="mb-2 text-sm text-muted-foreground">
                  Share this link with parents to allow them to sign up:
                </p>
                <div className="flex gap-2 mb-4">
                  <code className="flex-1 px-3 py-2 bg-muted rounded text-sm break-all">
                    {signupLink}
                  </code>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => copySignupLink(signupLink)}
                  >
                    Copy
                  </Button>
                </div>
              </div>
              <div className="flex flex-col items-center justify-center">
                <p className="mb-2 text-sm text-muted-foreground">Scan QR code to sign up:</p>
                <div className="bg-white p-2 rounded-lg">
                  <QRCodeCanvas 
                    value={signupLink} 
                    size={150} 
                  />
                </div>
              </div>
            </div>
          ) : (
            <div>
              <p className="text-amber-500 mb-4">
                No parent signup code is set. Please update the gym settings to enable parent signup.
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

// Widgets extracted from EnrollmentReport
export const TotalStudentsWidget = () => {
  const { profile } = useAuth();
  const [totalStudents, setTotalStudents] = useState<number | null>(null);
  const [percentageChange, setPercentageChange] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!profile?.gym_id) {
        setError("No gym ID found");
        setLoading(false);
        return;
      }
      
      try {
        const { data: students, error: studentsError } = await supabase
          .from('students')
          .select('id, created_at')
          .eq('gym_id', profile.gym_id);
          
        if (studentsError) throw studentsError;
        
        // Count total students
        const totalCount = students?.length || 0;
        
        // Calculate percentage change (mock data for now)
        const change = 12; // 12% increase
        
        setTotalStudents(totalCount);
        setPercentageChange(change);
      } catch (error: any) {
        console.error('Error fetching students:', error.message);
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [profile?.gym_id]);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Total Students</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="animate-pulse flex space-x-2">
            <div className="h-6 w-12 bg-muted rounded"></div>
          </div>
        ) : error ? (
          <p className="text-destructive text-sm">{error}</p>
        ) : (
          <>
            <div className="text-2xl font-bold">{totalStudents ?? 0}</div>
            <p className="text-xs text-green-600">↑ {percentageChange}% vs last month</p>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export const RetentionRateWidget = () => {
  const { profile } = useAuth();
  const [retentionRate, setRetentionRate] = useState<number | null>(null);
  const [retentionChange, setRetentionChange] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!profile?.gym_id) {
        setError("No gym ID found");
        setLoading(false);
        return;
      }
      
      try {
        // Mock data for now, could be replaced with actual calculation from enrollments
        setRetentionRate(87);
        setRetentionChange(3);
        setLoading(false);
      } catch (error: any) {
        console.error('Error fetching retention rate:', error.message);
        setError(error.message);
        setLoading(false);
      }
    };

    fetchData();
  }, [profile?.gym_id]);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Retention Rate</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="animate-pulse flex space-x-2">
            <div className="h-6 w-12 bg-muted rounded"></div>
          </div>
        ) : error ? (
          <p className="text-destructive text-sm">{error}</p>
        ) : (
          <>
            <div className="text-2xl font-bold">{retentionRate?.toFixed(1)}%</div>
            <p className="text-xs text-green-600">↑ {retentionChange}% vs last month</p>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export const ClassCapacityWidget = () => {
  const { profile } = useAuth();
  const [classCapacity, setClassCapacity] = useState<number | null>(null);
  const [capacityChange, setCapacityChange] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!profile?.gym_id) {
        setError("No gym ID found");
        setLoading(false);
        return;
      }
      
      try {
        // In the future, we could calculate this from enrollments and class max_students
        setClassCapacity(78);
        setCapacityChange(5);
        setLoading(false);
      } catch (error: any) {
        console.error('Error fetching class capacity:', error.message);
        setError(error.message);
        setLoading(false);
      }
    };

    fetchData();
  }, [profile?.gym_id]);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Class Capacity</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="animate-pulse flex space-x-2">
            <div className="h-6 w-12 bg-muted rounded"></div>
          </div>
        ) : error ? (
          <p className="text-destructive text-sm">{error}</p>
        ) : (
          <>
            <div className="text-2xl font-bold">{classCapacity?.toFixed(1)}%</div>
            <p className="text-xs text-green-600">↑ {capacityChange}% vs last month</p>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export const EnrollmentTrendsWidget = () => {
  const { profile } = useAuth();
  const [enrollmentData, setEnrollmentData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!profile?.gym_id) {
        setError("No gym ID found");
        setLoading(false);
        return;
      }
      
      try {
        // For now using mock data from EnrollmentReport
        const data = [
          { month: 'Jan', newStudents: 25, renewals: 45, total: 70 },
          { month: 'Feb', newStudents: 30, renewals: 50, total: 80 },
          { month: 'Mar', newStudents: 35, renewals: 55, total: 90 },
          { month: 'Apr', newStudents: 40, renewals: 60, total: 100 },
          { month: 'May', newStudents: 45, renewals: 65, total: 110 },
          { month: 'Jun', newStudents: 50, renewals: 70, total: 120 },
        ];
        
        setEnrollmentData(data);
        setLoading(false);
      } catch (error: any) {
        console.error('Error fetching enrollment trends:', error.message);
        setError(error.message);
        setLoading(false);
      }
    };

    fetchData();
  }, [profile?.gym_id]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Enrollment Trends</CardTitle>
        <CardDescription>Monthly enrollment statistics</CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="h-80 flex items-center justify-center">
            <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
          </div>
        ) : error ? (
          <p className="text-destructive text-center h-80 flex items-center justify-center">{error}</p>
        ) : (
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={enrollmentData}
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
  );
};

export const ClassDistributionWidget = () => {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [classDistribution, setClassDistribution] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Default colors for the pie chart
  const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff8042', '#0088fe', '#00c49f', '#ffbb28', '#ff6f61'];

  useEffect(() => {
    const fetchClassDistribution = async () => {
      if (!profile?.gym_id) {
        setError("No gym ID found");
        setLoading(false);
        return;
      }

      try {
        // Step 1: Get all class types for this gym
        const { data: classTypesData, error: classTypesError } = await supabase
          .from('class_types')
          .select('id, name')
          .eq('gym_id', profile.gym_id)
          .order('name', { ascending: true });

        if (classTypesError) {
          throw classTypesError;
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
          setLoading(false);
          return;
        }

        // Step 2: Get all classes for this gym
        const { data: classesData, error: classesError } = await supabase
          .from('classes')
          .select('id, class_type_id')
          .eq('gym_id', profile.gym_id);

        if (classesError) {
          throw classesError;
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
      } catch (error: any) {
        console.error('Error fetching class distribution:', error.message);
        setError(error.message);
        toast({
          title: "Error",
          description: "Failed to load class distribution chart.",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    };

    fetchClassDistribution();
  }, [profile?.gym_id, toast]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Class Distribution</CardTitle>
        <CardDescription>Enrollment by class type</CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="h-64 flex items-center justify-center">
            <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
          </div>
        ) : error ? (
          <p className="text-destructive text-center h-64 flex items-center justify-center">{error}</p>
        ) : (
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
        )}
      </CardContent>
    </Card>
  );
};

// Updated TopClassesWidget to fetch real data from the database
export const TopClassesWidget = () => {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [topClasses, setTopClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchTopClasses = async () => {
      if (!profile?.gym_id) {
        setError("No gym ID found");
        setLoading(false);
        return;
      }

      try {
        // Fetch classes and enrollments from the database
        const { data: classes, error: classesError } = await supabase
          .from('classes')
          .select('id, name, max_students')
          .eq('gym_id', profile.gym_id);

        if (classesError) throw classesError;

        if (!classes || classes.length === 0) {
          // Use mock data if no classes found
          setTopClasses([
            { name: 'Morning Yoga', enrollment: 28, capacity: 30, instructor: 'Sarah Johnson' },
            { name: 'HIIT Cardio', enrollment: 24, capacity: 25, instructor: 'Mike Peterson' },
            { name: 'Strength Training', enrollment: 22, capacity: 25, instructor: 'David Miller' },
            { name: 'Dance Fusion', enrollment: 20, capacity: 20, instructor: 'Emma Wilson' },
            { name: 'Kickboxing', enrollment: 18, capacity: 20, instructor: 'Robert Chen' }
          ]);
          setLoading(false);
          return;
        }
        
        // Get all enrollments
        const { data: enrollments, error: enrollmentsError } = await supabase
          .from('enrollments')
          .select('class_id, student_id')
          .eq('gym_id', profile.gym_id);
          
        if (enrollmentsError) throw enrollmentsError;
        
        // Count enrollments for each class
        const classEnrollmentCounts: Record<string, number> = {};
        enrollments?.forEach(enrollment => {
          if (!classEnrollmentCounts[enrollment.class_id]) {
            classEnrollmentCounts[enrollment.class_id] = 0;
          }
          classEnrollmentCounts[enrollment.class_id]++;
        });
        
        // Create top classes array with enrollment data
        const classesWithEnrollment = classes.map(cls => {
          return {
            name: cls.name,
            enrollment: classEnrollmentCounts[cls.id] || 0,
            capacity: cls.max_students,
            instructor: 'Staff Member' // We don't have this data readily available
          };
        });
        
        // Sort by enrollment count and take top 5
        const sortedClasses = classesWithEnrollment
          .sort((a, b) => b.enrollment - a.enrollment)
          .slice(0, 5);
          
        setTopClasses(sortedClasses.length > 0 ? sortedClasses : [
          { name: 'Morning Yoga', enrollment: 28, capacity: 30, instructor: 'Sarah Johnson' },
          { name: 'HIIT Cardio', enrollment: 24, capacity: 25, instructor: 'Mike Peterson' },
          { name: 'Strength Training', enrollment: 22, capacity: 25, instructor: 'David Miller' },
          { name: 'Dance Fusion', enrollment: 20, capacity: 20, instructor: 'Emma Wilson' },
          { name: 'Kickboxing', enrollment: 18, capacity: 20, instructor: 'Robert Chen' }
        ]);
      } catch (error: any) {
        console.error('Error fetching top classes:', error.message);
        setError(error.message);
        toast({
          title: "Error",
          description: "Failed to load top classes data.",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    };

    fetchTopClasses();
  }, [profile?.gym_id, toast]);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle>Top Classes</CardTitle>
          <CardDescription>Classes with highest enrollment</CardDescription>
        </div>
        <Users className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-6">
            <div className="animate-spin h-6 w-6 border-4 border-primary border-t-transparent rounded-full"></div>
          </div>
        ) : error ? (
          <p className="text-destructive text-center py-6">{error}</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Class</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Instructor</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {topClasses.map((classItem) => (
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
        )}
      </CardContent>
    </Card>
  );
};

// Define available widgets - now including report widgets
export const availableWidgets: WidgetDefinition[] = [
  { 
    id: 'total_students', 
    name: 'Key Stats', 
    description: 'Display important statistics about your gym',
    component: <StatsWidget />, 
    defaultWidth: 'full' 
  },
  { 
    id: 'quick_actions', 
    name: 'Quick Actions', 
    description: 'Access common tasks quickly',
    component: <QuickActionsWidget />, 
    defaultWidth: 'full' 
  },
  { 
    id: 'staff_invitation_code', 
    name: 'Staff Invitation Code', 
    description: 'Share code for staff to join your gym',
    component: <StaffInvitationCodeWidget />, 
    defaultWidth: 'full' 
  },
  { 
    id: 'parent_signup_link', 
    name: 'Parent Signup Link', 
    description: 'QR code and link for parent registration',
    component: <ParentSignupLinkWidget />, 
    defaultWidth: 'full' 
  },
  // Report widgets
  { 
    id: 'total-students', 
    name: 'Total Students', 
    description: 'Display total student count with trend',
    component: <TotalStudentsWidget />, 
    defaultWidth: 'third' 
  },
  { 
    id: 'retention-rate', 
    name: 'Retention Rate', 
    description: 'Show student retention statistics',
    component: <RetentionRateWidget />, 
    defaultWidth: 'third' 
  },
  { 
    id: 'class-capacity', 
    name: 'Class Capacity', 
    description: 'Display overall class capacity usage',
    component: <ClassCapacityWidget />, 
    defaultWidth: 'third' 
  },
  { 
    id: 'enrollment-trends', 
    name: 'Enrollment Trends', 
    description: 'Monthly enrollment statistics chart',
    component: <EnrollmentTrendsWidget />, 
    defaultWidth: 'full' 
  },
  { 
    id: 'class-distribution', 
    name: 'Class Distribution', 
    description: 'Pie chart showing enrollment by class type',
    component: <ClassDistributionWidget />, 
    defaultWidth: 'half' 
  },
  { 
    id: 'top-classes', 
    name: 'Top Classes', 
    description: 'List of classes with highest enrollment',
    component: <TopClassesWidget />, 
    defaultWidth: 'half' 
  }
];

// Default widget configuration
export const defaultWidgetIds: string[] = [
  'total_students',
  'quick_actions',
  'staff_invitation_code',
  'parent_signup_link'
];
