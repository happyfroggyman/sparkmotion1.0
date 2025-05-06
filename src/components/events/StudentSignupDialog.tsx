
import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface Student {
  id: string;
  first_name: string;
  last_name: string;
}

interface StudentSignupDialogProps {
  open: boolean;
  onClose: () => void;
  eventId: string;
  eventInstanceId: string;
  gymId: string;
  onStudentRegistered?: () => void;
}

const StudentSignupDialog = ({ 
  open, 
  onClose, 
  eventId, 
  eventInstanceId, 
  gymId, 
  onStudentRegistered 
}: StudentSignupDialogProps) => {
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      fetchStudents();
    }
  }, [open, gymId]);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      // Fetch all students for this gym
      const { data, error } = await supabase
        .from('students')
        .select('id, first_name, last_name')
        .eq('gym_id', gymId);

      if (error) throw error;

      // Fetch students already registered for this event instance
      const { data: registeredData, error: registeredError } = await supabase
        .from('event_registrations')
        .select('student_id')
        .eq('event_instance_id', eventInstanceId);

      if (registeredError) throw registeredError;

      // Filter out students who are already registered
      const registeredStudentIds = registeredData.map(reg => reg.student_id);
      const availableStudents = data.filter(student => !registeredStudentIds.includes(student.id));

      setStudents(availableStudents);
      
      // If there are available students, select the first one by default
      if (availableStudents.length > 0) {
        setSelectedStudentId(availableStudents[0].id);
      }
    } catch (error: any) {
      console.error('Error fetching students:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to load students',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!selectedStudentId) {
      toast({
        title: 'Selection Required',
        description: 'Please select a student to register',
        variant: 'destructive',
      });
      return;
    }

    setRegistering(true);
    try {
      console.log(`Registering student ${selectedStudentId} for event instance ${eventInstanceId}`);
      
      // Create registration using the event_instance_id instead of event_id
      const { data, error } = await supabase
        .from('event_registrations')
        .insert({
          student_id: selectedStudentId,
          event_instance_id: eventInstanceId,
          registration_date: new Date().toISOString(),
          attended: null,
          notes: null
        })
        .select();

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Student registered successfully',
      });

      // Callback to notify parent component of successful registration
      if (onStudentRegistered) {
        onStudentRegistered();
      }
      
      onClose();
    } catch (error: any) {
      console.error('Error registering student:', error);
      toast({
        title: 'Registration Failed',
        description: error.message || 'Failed to register student for event',
        variant: 'destructive',
      });
    } finally {
      setRegistering(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Register Student for Event</DialogTitle>
          <DialogDescription>
            Select a student to register for this event.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex justify-center py-6">
            <div className="animate-spin h-6 w-6 border-4 border-primary border-t-transparent rounded-full"></div>
          </div>
        ) : students.length === 0 ? (
          <div className="py-6 text-center">
            <p className="text-muted-foreground">All students are already registered for this event.</p>
          </div>
        ) : (
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="student">Student</Label>
              <Select 
                value={selectedStudentId} 
                onValueChange={setSelectedStudentId}
              >
                <SelectTrigger>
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
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button 
            onClick={handleRegister}
            disabled={registering || students.length === 0 || !selectedStudentId}
          >
            {registering ? 'Registering...' : 'Register'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default StudentSignupDialog;
