
import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Loader2 } from 'lucide-react';

interface Student {
  id: string;
  first_name: string;
  last_name: string;
  gym_id: string;
}

interface StudentSignupDialogProps {
  open: boolean;
  onClose: () => void;
  eventId: string;
  eventInstanceId: string;
  gymId: string;
  onStudentRegistered: () => void;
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
  const [registeredStudentIds, setRegisteredStudentIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      fetchStudents();
      fetchRegisteredStudents();
    }
  }, [open, eventId, eventInstanceId]);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      if (!gymId) {
        console.error("Gym ID is required to fetch students");
        return;
      }

      const { data, error } = await supabase
        .from('students')
        .select('id, first_name, last_name, gym_id')
        .eq('gym_id', gymId);

      if (error) throw error;

      console.log(`Fetched ${data?.length} students for gym ${gymId}`);
      setStudents(data || []);
    } catch (error: any) {
      console.error('Error fetching students:', error.message);
      toast({
        title: "Error",
        description: "Failed to load students. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchRegisteredStudents = async () => {
    try {
      // If we have an instance ID, use that for the query
      if (eventInstanceId) {
        try {
          const { data, error } = await supabase
            .from('event_registrations')
            .select('student_id')
            .eq('event_instance_id', eventInstanceId);

          if (error) {
            // If we get a column does not exist error, the migration hasn't been run yet
            if (error.code === '42703' && error.message?.includes('event_instance_id')) {
              console.log('event_instance_id column does not exist, falling back to event_id query');
              fetchRegisteredStudentsByEventId();
              return;
            }
            throw error;
          }

          console.log(`Found ${data?.length} registrations for event instance ${eventInstanceId}`);
          setRegisteredStudentIds(data?.map(reg => reg.student_id) || []);
        } catch (error: any) {
          console.error('Error fetching registrations by instance_id:', error);
          // Fall back to event_id query
          fetchRegisteredStudentsByEventId();
        }
      } else {
        fetchRegisteredStudentsByEventId();
      }
    } catch (error: any) {
      console.error('Error fetching registered students:', error.message);
      toast({
        title: "Error",
        description: "Failed to load registered students.",
        variant: "destructive"
      });
    }
  };

  const fetchRegisteredStudentsByEventId = async () => {
    try {
      const { data, error } = await supabase
        .from('event_registrations')
        .select('student_id')
        .eq('event_id', eventId);

      if (error) throw error;

      console.log(`Found ${data?.length} registrations for event ${eventId}`);
      setRegisteredStudentIds(data?.map(reg => reg.student_id) || []);
    } catch (error: any) {
      console.error('Error fetching registrations by event_id:', error.message);
      toast({
        title: "Error",
        description: "Failed to load registered students.",
        variant: "destructive"
      });
    }
  };

  const handleRegister = async () => {
    if (!selectedStudent) {
      toast({
        title: "Error",
        description: "Please select a student to register.",
        variant: "destructive"
      });
      return;
    }

    if (registeredStudentIds.includes(selectedStudent)) {
      toast({
        title: "Already Registered",
        description: "This student is already registered for the event.",
        variant: "destructive"
      });
      return;
    }

    setSubmitting(true);
    try {
      const registrationData: any = {
        student_id: selectedStudent,
        registration_date: new Date().toISOString()
      };

      // If we have an instance ID and the column exists, use it
      if (eventInstanceId) {
        try {
          // First, check if the event_instance_id column exists
          const { error: checkError } = await supabase
            .from('event_registrations')
            .select('event_instance_id')
            .limit(1);

          // If we don't get a column doesn't exist error, we can use the column
          if (!checkError || checkError.code !== '42703') {
            registrationData.event_instance_id = eventInstanceId;
          } else {
            // Fall back to using event_id
            registrationData.event_id = eventId;
          }
        } catch (error) {
          console.warn('Error checking for event_instance_id column:', error);
          // Continue by setting event_id
          registrationData.event_id = eventId;
        }
      } else {
        // No instance ID, use event_id
        registrationData.event_id = eventId;
      }

      console.log('Registering student with data:', registrationData);

      const { data, error } = await supabase
        .from('event_registrations')
        .insert(registrationData)
        .select();

      if (error) throw error;

      console.log('Student registration successful:', data);
      toast({
        title: "Success",
        description: "Student successfully registered for the event.",
      });

      onStudentRegistered();
      onClose();
    } catch (error: any) {
      console.error('Error registering student:', error);
      toast({
        title: "Error",
        description: `Failed to register student: ${error.message}`,
        variant: "destructive"
      });
    } finally {
      setSubmitting(false);
    }
  };

  const filteredStudents = students.filter(student => {
    const fullName = `${student.first_name} ${student.last_name}`.toLowerCase();
    return fullName.includes(search.toLowerCase()) && !registeredStudentIds.includes(student.id);
  });

  return (
    <Dialog open={open} onOpenChange={(open) => !submitting && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Register Student for Event</DialogTitle>
          <DialogDescription>
            Select a student to register for this event.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="search">Search Students</Label>
            <Input
              id="search"
              placeholder="Search by name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {loading ? (
            <div className="flex justify-center p-4">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="text-center py-4 text-muted-foreground">
              {search ? "No students found matching your search." : "No available students to register."}
            </div>
          ) : (
            <ScrollArea className="h-72 rounded-md border p-2">
              <div className="space-y-1">
                {filteredStudents.map((student) => (
                  <div
                    key={student.id}
                    className={`flex items-center space-x-2 rounded-md p-2 cursor-pointer ${
                      selectedStudent === student.id ? "bg-accent text-accent-foreground" : "hover:bg-muted"
                    }`}
                    onClick={() => setSelectedStudent(student.id)}
                  >
                    <div className="flex-1">
                      <div className="font-medium">{student.first_name} {student.last_name}</div>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </div>

        <DialogFooter className="flex space-x-2 sm:justify-end">
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button onClick={handleRegister} disabled={!selectedStudent || submitting || loading}>
            {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Register
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default StudentSignupDialog;
