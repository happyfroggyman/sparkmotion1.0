
import React, { useState, useEffect } from 'react';
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';

interface Student {
  id: string;
  first_name: string;
  last_name: string;
}

interface StudentSignupDialogProps {
  open: boolean;
  onClose: () => void;
  eventId: string;
  eventInstanceId: string; // New prop for the event instance
  gymId: string;
  onStudentRegistered?: () => void;
}

const StudentSignupDialog: React.FC<StudentSignupDialogProps> = ({
  open,
  onClose,
  eventId,
  eventInstanceId,
  gymId,
  onStudentRegistered
}) => {
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      fetchAvailableStudents();
    }
  }, [open, eventId, eventInstanceId, gymId]);

  const fetchAvailableStudents = async () => {
    setLoading(true);
    try {
      // First, get all students for this gym
      const { data: allStudents, error: studentsError } = await supabase
        .from('students')
        .select('id, first_name, last_name')
        .eq('gym_id', gymId)
        .order('first_name');

      if (studentsError) throw studentsError;

      // Then, get students who are already registered for this specific event instance
      const { data: registeredStudents, error: registeredError } = await supabase
        .from('event_registrations')
        .select('student_id')
        .eq('event_instance_id', eventInstanceId);

      if (registeredError) throw registeredError;

      // Filter out students who are already registered
      const registeredIds = registeredStudents.map(r => r.student_id);
      const availableStudents = allStudents.filter(s => !registeredIds.includes(s.id));

      console.log(`Found ${availableStudents.length} available students out of ${allStudents.length} total students`);
      setStudents(availableStudents);
      
      // Set the first student as selected if available
      if (availableStudents.length > 0) {
        setSelectedStudentId(availableStudents[0].id);
      } else {
        setSelectedStudentId('');
      }
    } catch (error: any) {
      console.error('Error fetching available students:', error);
      toast({
        title: 'Error',
        description: 'Could not load available students',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async () => {
    if (!selectedStudentId) {
      toast({
        title: 'Error',
        description: 'Please select a student',
        variant: 'destructive',
      });
      return;
    }

    setSubmitting(true);
    try {
      // Create registration with event_instance_id instead of event_id
      const { data, error } = await supabase
        .from('event_registrations')
        .insert({
          event_id: eventId, // Keep for backward compatibility
          event_instance_id: eventInstanceId, // New field
          student_id: selectedStudentId,
          registration_date: new Date().toISOString(),
          attended: false
        })
        .select();

      if (error) {
        throw error;
      }

      console.log('Registration created:', data);
      
      toast({
        title: 'Success',
        description: 'Student registered for the event',
      });
      
      if (onStudentRegistered) {
        onStudentRegistered();
      }
      
      onClose();
    } catch (error: any) {
      console.error('Error registering student:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to register student',
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Register Student for Event</DialogTitle>
          <DialogDescription>
            Select a student to register for this event.
          </DialogDescription>
        </DialogHeader>
        
        <div className="grid gap-4 py-4">
          {loading ? (
            <div className="flex justify-center py-4">
              <div className="animate-spin h-6 w-6 border-4 border-primary border-t-transparent rounded-full"></div>
            </div>
          ) : students.length === 0 ? (
            <p>No available students. All students are already registered for this event.</p>
          ) : (
            <div className="grid gap-2">
              <Label htmlFor="student">Select Student</Label>
              <Select
                value={selectedStudentId}
                onValueChange={setSelectedStudentId}
              >
                <SelectTrigger id="student">
                  <SelectValue placeholder="Select a student" />
                </SelectTrigger>
                <SelectContent>
                  {students.map((student) => (
                    <SelectItem key={student.id} value={student.id}>
                      {student.first_name} {student.last_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
        
        <DialogFooter>
          <Button 
            variant="outline" 
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button 
            onClick={handleSignup}
            disabled={loading || submitting || students.length === 0}
          >
            {submitting ? 'Registering...' : 'Register'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default StudentSignupDialog;
