
import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StudentForm } from '@/components/students/StudentForm';
import { StudentList } from '@/components/students/StudentList';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { UserPlus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { getStudentTableName, dynamicTable } from '@/utils/dynamicTables';

const Students = () => {
  const [isAddingStudent, setIsAddingStudent] = useState(false);
  const [studentTableName, setStudentTableName] = useState<string | null>(null);
  const { toast } = useToast();
  const { user } = useAuth();

  // Get the dynamic table name for this profile
  useEffect(() => {
    const fetchTableName = async () => {
      if (user) {
        const tableName = await getStudentTableName(user.id);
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
        return [];
      }
      
      const { data, error } = await dynamicTable(studentTableName)
        .select('*')
        .eq('profile_id', user.id)
        .order('last_name', { ascending: true });

      if (error) {
        toast({
          title: 'Error loading students',
          description: error.message,
          variant: 'destructive',
        });
        throw error;
      }
      
      return data || [];
    },
    // Only run the query if the user is authenticated and we have a table name
    enabled: !!user && !!studentTableName,
  });

  const handleAddStudent = () => {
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
      {/* Page Header */}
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
          disabled={!studentTableName}
        >
          <UserPlus className="mr-2 h-4 w-4" />
          Add New Student
        </Button>
      </div>
      
      {/* Student List */}
      <StudentList 
        students={students || []} 
        isLoading={isLoading || !studentTableName} 
        onStudentDeleted={handleStudentDeleted}
        tableName={studentTableName}
      />
      
      {/* New Student Dialog */}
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
