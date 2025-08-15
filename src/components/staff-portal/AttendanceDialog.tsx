import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Calendar as CalendarIcon, Loader2, Trash2 } from 'lucide-react';
import { format, formatISO, parseISO } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { getInstructorName } from '@/utils/classDetailsUtils';

interface AttendanceDialogProps {
  student: any | null;
  isOpen: boolean;
  onClose: () => void;
}

export function AttendanceDialog({ student, isOpen, onClose }: AttendanceDialogProps) {
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [instructorNames, setInstructorNames] = useState<Record<string, string>>({});
  const { toast } = useToast();
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const gymId = profile?.gym_id;

  // Fetch student's enrollments and classes
  const { data: enrollments, isLoading: enrollmentsLoading } = useQuery({
    queryKey: ['student-enrollments', student?.id],
    queryFn: async () => {
      if (!student?.id || !gymId) return [];
      const { data, error } = await supabase
        .from('enrollments')
        .select(`
          *,
          classes:class_id (
            id,
            name,
            instructor,
            start_time,
            end_time
          )
        `)
        .eq('student_id', student.id)
        .eq('gym_id', gymId)
        .eq('active', true);
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!student?.id && !!gymId && isOpen,
  });

  // Fetch attendance history
  const { data: attendanceHistory, isLoading: attendanceLoading } = useQuery({
    queryKey: ['student-attendance', student?.id],
    queryFn: async () => {
      if (!student?.id || !gymId) return [];
      const { data, error } = await supabase
        .from('attendance')
        .select(`
          *,
          classes:class_id (
            id,
            name,
            users:instructor_id (
              id,
              first_name,
              last_name
            )
          )
        `)
        .eq('student_id', student.id)
        .eq('gym_id', gymId)
        .order('date', { ascending: false });
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!student?.id && !!gymId && isOpen,
  });

  // Mark attendance mutation
  const markAttendanceMutation = useMutation({
    mutationFn: async ({ date, classId, status }: { date: string; classId: string; status: string }) => {
      if (!student?.id || !gymId) throw new Error('Missing required data');

      // Check if attendance record already exists
      const { data: existing } = await supabase
        .from('attendance')
        .select('id')
        .eq('student_id', student.id)
        .eq('class_id', classId)
        .eq('date', date)
        .eq('gym_id', gymId)
        .single();

      if (existing) {
        // Update existing record
        const { error } = await supabase
          .from('attendance')
          .update({
            status,
            present: status === 'present'
          })
          .eq('id', existing.id);
        if (error) throw error;
      } else {
        // Create new record
        const { error } = await supabase
          .from('attendance')
          .insert({
            student_id: student.id,
            class_id: classId,
            date,
            status,
            present: status === 'present',
            gym_id: gymId
          });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Attendance recorded successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['student-attendance', student?.id] });
      setSelectedDate(undefined);
      setSelectedClassId('');
    },
    onError: (error: any) => {
      console.error('Error recording attendance:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to record attendance",
        variant: "destructive",
      });
    },
  });

  // Delete attendance mutation
  const deleteAttendanceMutation = useMutation({
    mutationFn: async (attendanceId: string) => {
      const { error } = await supabase
        .from('attendance')
        .delete()
        .eq('id', attendanceId)
        .eq('gym_id', gymId); // Ensure they can only delete from their gym
      
      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Attendance record deleted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['student-attendance', student?.id] });
    },
    onError: (error: any) => {
      console.error('Error deleting attendance:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to delete attendance record",
        variant: "destructive",
      });
    },
  });

  // Fetch instructor names when enrollments are loaded
  useEffect(() => {
    const fetchInstructorNames = async () => {
      if (!enrollments || enrollments.length === 0) return;

      const instructorIds = enrollments
        .map(enrollment => enrollment.classes?.instructor)
        .filter(instructorId => instructorId && !instructorNames[instructorId]);

      if (instructorIds.length === 0) return;

      const names: Record<string, string> = { ...instructorNames };
      
      for (const instructorId of instructorIds) {
        try {
          const name = await getInstructorName(instructorId);
          names[instructorId] = name;
        } catch (error) {
          console.error('Error fetching instructor name:', error);
          names[instructorId] = 'Unknown Instructor';
        }
      }

      setInstructorNames(names);
    };

    fetchInstructorNames();
  }, [enrollments, instructorNames]);

  const handleMarkAttendance = (status: 'present' | 'absent') => {
    if (!selectedDate || !selectedClassId) {
      toast({
        title: "Error",
        description: "Please select a date and class",
        variant: "destructive",
      });
      return;
    }

    markAttendanceMutation.mutate({
      date: formatISO(selectedDate, { representation: 'date' }),
      classId: selectedClassId,
      status
    });
  };

  if (!student) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            Attendance for {student.first_name} {student.last_name}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Mark New Attendance */}
          <div className="border rounded-lg p-4 space-y-4">
            <h3 className="font-semibold">Record Attendance</h3>
            <div className="flex gap-4 items-end flex-wrap">
              <div className="space-y-2">
                <label className="text-sm font-medium">Date</label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-[240px] justify-start text-left font-normal",
                        !selectedDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {selectedDate ? format(selectedDate, "PPP") : <span>Pick a date</span>}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={selectedDate}
                      onSelect={setSelectedDate}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Class</label>
                <select
                  className="border rounded-md px-3 py-2 w-[300px]"
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                >
                  <option value="">Select a class</option>
                  {enrollments?.map((enrollment: any) => {
                    const instructorName = instructorNames[enrollment.classes.instructor] || enrollment.classes.instructor || 'Unknown Instructor';
                    const classTime = enrollment.classes.start_time ? format(new Date(`1970-01-01T${enrollment.classes.start_time}`), 'HH:mm') : '';
                    return (
                      <option key={enrollment.classes.id} value={enrollment.classes.id}>
                        {enrollment.classes.name} - Instructor: {instructorName}{classTime && ` - ${classTime}`}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="space-x-2">
                <Button
                  onClick={() => handleMarkAttendance('present')}
                  disabled={markAttendanceMutation.isPending || !selectedDate || !selectedClassId}
                  className="bg-green-600 hover:bg-green-700"
                >
                  {markAttendanceMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Mark Present
                </Button>
                <Button
                  onClick={() => handleMarkAttendance('absent')}
                  disabled={markAttendanceMutation.isPending || !selectedDate || !selectedClassId}
                  variant="destructive"
                >
                  {markAttendanceMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Mark Absent
                </Button>
              </div>
            </div>
          </div>

          {/* Attendance History */}
          <div className="space-y-4">
            <h3 className="font-semibold">Attendance History</h3>
            {attendanceLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
            ) : attendanceHistory?.length ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Class</TableHead>
                    <TableHead>Instructor</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {attendanceHistory.map((record: any) => {
                    // Fix date display by parsing as ISO date (avoids timezone issues)
                    const attendanceDate = parseISO(record.date + 'T00:00:00');
                    
                    // Get instructor name from the joined users table
                    const instructorName = record.classes?.users?.first_name && record.classes?.users?.last_name
                      ? `${record.classes.users.first_name} ${record.classes.users.last_name}`
                      : 'Unknown Instructor';

                    return (
                      <TableRow key={record.id}>
                        <TableCell>{format(attendanceDate, 'MMM dd, yyyy')}</TableCell>
                        <TableCell>{record.classes?.name || 'Unknown Class'}</TableCell>
                        <TableCell>{instructorName}</TableCell>
                        <TableCell>
                          <span className={cn(
                            "px-2 py-1 rounded-full text-xs font-medium",
                            record.status === 'present' 
                              ? "bg-green-100 text-green-800" 
                              : "bg-red-100 text-red-800"
                          )}>
                            {record.status === 'present' ? 'Present' : 'Absent'}
                          </span>
                        </TableCell>
                        <TableCell>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                                disabled={deleteAttendanceMutation.isPending}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Attendance Record</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to delete this attendance record for {format(attendanceDate, 'MMM dd, yyyy')}? This action cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => deleteAttendanceMutation.mutate(record.id)}
                                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                No attendance records found
              </div>
            )}
          </div>

          {/* Current Enrollments */}
          <div className="space-y-4">
            <h3 className="font-semibold">Current Enrollments</h3>
            {enrollmentsLoading ? (
              <div className="flex justify-center py-4">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
            ) : enrollments?.length ? (
              <div className="grid gap-2">
                {enrollments.map((enrollment: any) => {
                  const instructorName = instructorNames[enrollment.classes.instructor] || enrollment.classes.instructor || 'Unassigned';
                  return (
                    <div key={enrollment.id} className="border rounded-md p-3">
                      <div className="font-medium">{enrollment.classes.name}</div>
                      <div className="text-sm text-muted-foreground">
                        Instructor: {instructorName}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Time: {enrollment.classes.start_time} - {enrollment.classes.end_time}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-4 text-muted-foreground">
                No active enrollments found
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}