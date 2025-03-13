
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
import { supabase } from '@/integrations/supabase/client';

// Define a more specific Student interface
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

const Students = () => {
  const [isAddingStudent, setIsAddingStudent] = useState(false);
  const [studentTableName, setStudentTableName] = useState<string | null>(null);
  const { toast } = useToast();
  const { user } = useAuth();

  // Helper function to create student table for this user if it doesn't exist
  const createStudentTableIfNeeded = async () => {
    if (!user) return null;
    
    try {
      // First check if we already have a table name
      const existingTableName = await getStudentTableName(user.id);
      if (existingTableName) {
        console.log('Using existing student table:', existingTableName);
        return existingTableName;
      }
      
      // If not, create a new table entry for this user
      console.log('Creating new student table entry for user:', user.id);
      
      // We'll use the profile_students table for new users
      const tableName = 'profile_students';
      
      // Create entry in profile_student_tables to associate the user with this table
      const { error } = await supabase
        .from('profile_student_tables')
        .insert([
          { profile_id: user.id, table_name: tableName }
        ]);
        
      if (error) {
        console.error('Error creating student table entry:', error);
        toast({
          title: 'Error setting up student records',
          description: error.message,
          variant: 'destructive',
        });
        return null;
      }
      
      console.log('Created new student table entry:', tableName);
      return tableName;
    } catch (error: any) {
      console.error('Error in createStudentTableIfNeeded:', error);
      toast({
        title: 'Error setting up student records',
        description: error.message,
        variant: 'destructive',
      });
      return null;
    }
  };

  useEffect(() => {
    const fetchTableName = async () => {
      if (user) {
        console.log('Fetching table name for user:', user.id);
        // Try to get existing table or create a new one
        const tableName = await createStudentTableIfNeeded();
        console.log('Setting student table name:', tableName);
        setStudentTableName(tableName);
      }
    };
    
    fetchTableName();
  }, [user]);

  const { data: students, isLoading, refetch } = useQuery({
    queryKey: ['students', user?.id, studentTableName],
    queryFn: async () => {
      if (!user || !studentTableName) {
        console.log('User or table name not available, returning empty array');
        return [] as Student[];
      }
      
      console.log(`Fetching students from table: ${studentTableName} for profile: ${user.id}`);
      const { data, error } = await dynamicTable(studentTableName)
        .select('*')
        .eq('profile_id', user.id)
        .order('last_name', { ascending: true });

      if (error) {
        console.error('Error loading students:', error);
        toast({
          title: 'Error loading students',
          description: error.message,
          variant: 'destructive',
        });
        throw error;
      }
      
      console.log('Students data retrieved:', data);
      // Convert to unknown first and then to Student[] to avoid type errors
      return (data as unknown as Student[]) || [];
    },
    enabled: !!user && !!studentTableName,
  });

  const handleAddStudent = () => {
    console.log('Add student button clicked, setting isAddingStudent to true');
    setIsAddingStudent(true);
  };

  const handleStudentAdded = () => {
    setIsAddingStudent(false);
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
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 mt-2">
        <div>
          <h1 className="text-3xl font-bold">Students</h1>
          <p className="text-muted-foreground">Manage your class roster</p>
          {studentTableName && (
            <p className="text-xs text-muted-foreground mt-1">Using table: {studentTableName}</p>
          )}
        </div>
        
        <Button 
          onClick={handleAddStudent} 
          className="mt-4 md:mt-0"
        >
          <UserPlus className="mr-2 h-4 w-4" />
          Add New Student
        </Button>
      </div>
      
      <StudentList 
        students={students as Student[] || []} 
        isLoading={isLoading || !studentTableName} 
        onStudentDeleted={handleStudentDeleted}
        tableName={studentTableName}
      />
      
      <Dialog open={isAddingStudent} onOpenChange={setIsAddingStudent}>
        <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Student</DialogTitle>
            <DialogDescription>
              Register a new student to the system
            </DialogDescription>
          </DialogHeader>
          {studentTableName && (
            <StudentForm 
              onSuccess={handleStudentAdded} 
              onCancel={() => setIsAddingStudent(false)} 
              tableName={studentTableName}
            />
          )}
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default Students;
