
import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';

interface Student {
  id: string;
  first_name: string;
  last_name: string;
  avatar_url?: string | null;
}

interface StudentSignupDialogProps {
  open: boolean;
  onClose: () => void;
  eventId: string;
  gymId: string;
  onStudentRegistered: () => void;
}

const StudentSignupDialog = ({ 
  open, 
  onClose, 
  eventId, 
  gymId,
  onStudentRegistered 
}: StudentSignupDialogProps) => {
  const [students, setStudents] = useState<Student[]>([]);
  const [filteredStudents, setFilteredStudents] = useState<Student[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [registering, setRegistering] = useState(false);
  const { toast } = useToast();

  // Fetch students from this gym
  useEffect(() => {
    if (open && gymId) {
      fetchStudents();
    }
  }, [open, gymId]);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('students')
        .select('id, first_name, last_name, avatar_url')
        .eq('gym_id', gymId);

      if (error) {
        throw error;
      }

      // Get already registered students
      const { data: registeredData, error: registeredError } = await supabase
        .from('event_registrations')
        .select('student_id')
        .eq('event_id', eventId);

      if (registeredError) {
        throw registeredError;
      }

      // Filter out already registered students
      const registeredIds = registeredData?.map(reg => reg.student_id) || [];
      const availableStudents = data?.filter(student => !registeredIds.includes(student.id)) || [];

      setStudents(availableStudents);
      setFilteredStudents(availableStudents);
    } catch (error: any) {
      console.error('Error fetching students:', error);
      toast({
        title: 'Error',
        description: 'Could not load students',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  // Handle search
  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredStudents(students);
    } else {
      const query = searchQuery.toLowerCase();
      const filtered = students.filter(
        student => 
          student.first_name.toLowerCase().includes(query) || 
          student.last_name.toLowerCase().includes(query)
      );
      setFilteredStudents(filtered);
    }
  }, [searchQuery, students]);

  // Register student for event
  const handleRegisterStudent = async (studentId: string) => {
    setRegistering(true);
    try {
      const { error } = await supabase
        .from('event_registrations')
        .insert({
          event_id: eventId,
          student_id: studentId,
          registration_date: new Date().toISOString(),
        });

      if (error) {
        throw error;
      }

      toast({
        title: 'Success',
        description: 'Student registered successfully',
        variant: 'default', // Changed from 'success' to 'default' to match available variants
      });
      
      onStudentRegistered();
      onClose();
    } catch (error: any) {
      console.error('Error registering student:', error);
      toast({
        title: 'Error',
        description: 'Could not register student',
        variant: 'destructive',
      });
    } finally {
      setRegistering(false);
    }
  };

  // Get initials for avatar fallback
  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Register Student for Event</DialogTitle>
        </DialogHeader>
        
        <div className="py-4">
          <Input
            startIcon={<Search className="h-4 w-4" />}
            placeholder="Search students..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="mb-4"
          />
          
          {loading ? (
            <div className="flex justify-center py-4">
              <div className="animate-spin h-6 w-6 border-4 border-primary border-t-transparent rounded-full"></div>
            </div>
          ) : filteredStudents.length > 0 ? (
            <div className="max-h-72 overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredStudents.map((student) => (
                    <TableRow key={student.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar>
                            <AvatarImage src={student.avatar_url || ''} alt={`${student.first_name} ${student.last_name}`} />
                            <AvatarFallback>{getInitials(student.first_name, student.last_name)}</AvatarFallback>
                          </Avatar>
                          <span>{student.first_name} {student.last_name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button 
                          size="sm" 
                          onClick={() => handleRegisterStudent(student.id)}
                          disabled={registering}
                        >
                          Register
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-4">
              {students.length > 0 
                ? "No students found matching your search" 
                : "No available students to register"}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default StudentSignupDialog;
