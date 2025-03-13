
import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StudentForm } from '@/components/students/StudentForm';
import { StudentList } from '@/components/students/StudentList';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { UserPlus } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { getStudentTableName, dynamicTable } from '@/utils/dynamicTables';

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
  const [showStudentForm, setShowStudentForm] = useState(false);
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

  // Fetch students from dynamic Supabase table
  const { data: students, isLoading, refetch } = useQuery({
    queryKey: ['students', user?.id, studentTableName],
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

  const handleAddStudent = () => {
    setShowStudentForm(true);
  };

  const handleStudentAdded = () => {
    setShowStudentForm(false);
    refetch();
    toast({
      title: 'Success',
      description: 'Student has been registered successfully',
    });
  };

  const handleStudentDeleted = () => {
    refetch();
    toast({
      title: 'Student removed',
      description: 'Student has been successfully removed from your records',
    });
  };

  return (
    <DashboardLayout>
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 mt-2">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Welcome to your coaching dashboard</p>
          {studentTableName && (
            <p className="text-xs text-muted-foreground mt-1">Using table: {studentTableName}</p>
          )}
        </div>
        
        <Button 
          onClick={handleAddStudent} 
          className="mt-4 md:mt-0"
          disabled={!studentTableName}
        >
          <UserPlus className="mr-2 h-4 w-4" />
          Add New Student
        </Button>
      </div>
      
      {/* Student List */}
      <StudentList 
        students={students as Student[] || []} 
        isLoading={isLoading || !studentTableName} 
        onStudentDeleted={handleStudentDeleted}
        tableName={studentTableName}
      />
      
      {/* New Student Dialog */}
      <Dialog open={showStudentForm} onOpenChange={setShowStudentForm}>
        <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Student</DialogTitle>
            <DialogDescription>
              Register a new student to the system
            </DialogDescription>
          </DialogHeader>
          {showStudentForm && studentTableName && (
            <StudentForm 
              onSuccess={handleStudentAdded} 
              onCancel={() => setShowStudentForm(false)} 
              tableName={studentTableName}
            />
          )}
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default Dashboard;
