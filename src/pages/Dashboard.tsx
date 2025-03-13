
import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/dashboard/StatCard';
import { QuickActions } from '@/components/dashboard/QuickActions';
import { ClassCalendar } from '@/components/calendar/ClassCalendar';
import { AIChatbot } from '@/components/chat/AIChatbot';
import { ReportsDashboard } from '@/components/reports/ReportsDashboard';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { getStudentTableName, dynamicTable } from '@/utils/dynamicTables';
import { Users, Calendar, DollarSign, Activity } from 'lucide-react';

// Define the Student type to avoid type errors
interface Student {
  id: string;
  first_name: string;
  last_name: string;
  date_of_birth?: string;
  gender?: string;
  skill_level?: string;
  email?: string;
  phone?: string;
  medical_info?: string;
  parent_name?: string;
  relationship?: string;
  address?: string;
  city?: string;
  state?: string;
  zip?: string;
  profile_id: string;
  created_at: string;
  updated_at: string;
}

const Dashboard = () => {
  const [studentTableName, setStudentTableName] = useState<string | null>(null);
  const { toast } = useToast();
  const { user } = useAuth();

  // Get the dynamic table name for this profile
  useEffect(() => {
    const fetchTableName = async () => {
      if (user) {
        console.log('Dashboard: Fetching table name for user:', user.id);
        const tableName = await getStudentTableName(user.id);
        console.log('Dashboard: Setting student table name:', tableName);
        setStudentTableName(tableName);
      }
    };
    
    fetchTableName();
  }, [user]);

  // Fetch students count from dynamic Supabase table
  const { data: students, isLoading } = useQuery({
    queryKey: ['students-count', user?.id, studentTableName],
    queryFn: async () => {
      // Check if user is authenticated and we have a table name
      if (!user || !studentTableName) {
        console.log('Dashboard: User or table name not available, returning empty array');
        return [] as Student[];
      }
      
      console.log(`Dashboard: Fetching students from table: ${studentTableName} for profile: ${user.id}`);
      const { data, error } = await dynamicTable(studentTableName)
        .select('*')
        .eq('profile_id', user.id)
        .order('last_name', { ascending: true });

      if (error) {
        console.error('Dashboard: Error loading students:', error);
        toast({
          title: 'Error loading students',
          description: error.message,
          variant: 'destructive',
        });
        throw error;
      }
      
      console.log('Dashboard: Students data retrieved:', data);
      // Convert to unknown first and then to Student[] to avoid type errors
      return (data as unknown as Student[]) || [];
    },
    // Only run the query if the user is authenticated and we have a table name
    enabled: !!user && !!studentTableName,
  });

  const studentCount = students?.length || 0;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Welcome to your coaching dashboard</p>
        </div>
        
        {/* Stats Row */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatCard 
            title="Students"
            value={studentCount.toString()}
            description="Total registered"
            trend={{
              value: "12.5%",
              isPositive: true
            }}
            icon={<Users className="h-4 w-4" />}
          />
          <StatCard 
            title="Classes"
            value="24"
            description="This week"
            trend={{
              value: "4.2%",
              isPositive: true
            }}
            icon={<Calendar className="h-4 w-4" />}
          />
          <StatCard 
            title="Revenue"
            value="$4,891"
            description="This month"
            trend={{
              value: "10.6%",
              isPositive: true
            }}
            icon={<DollarSign className="h-4 w-4" />}
          />
          <StatCard 
            title="Renewal Rate"
            value="86%"
            description="Last 30 days"
            trend={{
              value: "2.3%",
              isPositive: false
            }}
            icon={<Activity className="h-4 w-4" />}
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Quick Actions */}
          <QuickActions />
          
          {/* Class Calendar */}
          <ClassCalendar />
        </div>
        
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* AI Chatbot */}
          <AIChatbot />
          
          {/* Reports Dashboard */}
          <ReportsDashboard />
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;
