import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useOutletContext } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StudentForm } from '@/components/students/StudentForm';
import { StudentList } from '@/components/students/StudentList';
import { ParentList } from '@/components/students/ParentList';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { UserPlus, Search } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';

const Students = () => {
  const [isAddingStudent, setIsAddingStudent] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('students');
  const { toast } = useToast();
  const context = useOutletContext<{ gymId?: string }>();
  const gymId = context?.gymId;

  // Fetch students from Supabase using gym_id from outlet context
  const { data: students, isLoading, refetch } = useQuery({
    queryKey: ['students', gymId],
    queryFn: async () => {
      if (!gymId) {
        throw new Error('No gym ID found for current user');
      }
      
      const { data, error } = await supabase
        .from('students')
        .select('*')
        .eq('gym_id', gymId)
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
      
      return data || [];
    },
    enabled: !!gymId,
    refetchOnWindowFocus: false,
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

  // Handle search input change
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    console.log('Search term updated:', e.target.value);
  };

  // Filter students based on search term
  const filteredStudents = students ? students.filter(student => {
    if (!searchTerm.trim()) return true;
    
    const searchLower = searchTerm.toLowerCase();
    
    return (
      student.first_name?.toLowerCase().includes(searchLower) ||
      student.last_name?.toLowerCase().includes(searchLower) ||
      student.email?.toLowerCase().includes(searchLower) ||
      student.phone?.toLowerCase().includes(searchLower) ||
      student.skill_level?.toLowerCase().includes(searchLower)
    );
  }) : [];

  return (
    <DashboardLayout>
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 mt-2">
        <div>
          <h1 className="text-3xl font-bold">Students & Parents</h1>
          <p className="text-muted-foreground">Manage your class roster and parent directory</p>
        </div>
        
        {activeTab === 'students' && (
          <Button 
            onClick={handleAddStudent} 
            className="mt-4 md:mt-0"
          >
            <UserPlus className="mr-2 h-4 w-4" />
            Add New Student
          </Button>
        )}
      </div>
      
      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="students">Students</TabsTrigger>
          <TabsTrigger value="parents">Parents</TabsTrigger>
        </TabsList>
        
        <TabsContent value="students" className="space-y-6">
          {/* Search Bar */}
          <div>
            <div className="relative">
              <Input
                placeholder="Search students by name, email, phone or skill level..."
                value={searchTerm}
                onChange={handleSearchChange}
                className="pl-10"
              />
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            </div>
          </div>
          
          {/* Student List */}
          <StudentList students={filteredStudents} isLoading={isLoading} />
        </TabsContent>
        
        <TabsContent value="parents">
          {gymId ? (
            <ParentList gymId={gymId} />
          ) : (
            <div className="text-center py-10">
              <p className="text-muted-foreground">No gym ID found</p>
            </div>
          )}
        </TabsContent>
      </Tabs>
      
      {/* New Student Dialog */}
      <Dialog open={isAddingStudent} onOpenChange={setIsAddingStudent}>
        <DialogContent className="sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>Add New Student</DialogTitle>
            <DialogDescription>
              Register a new student to the system
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="h-[65vh] pr-4">
            <StudentForm onSuccess={handleStudentAdded} onCancel={() => setIsAddingStudent(false)} />
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default Students;
