import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { format } from 'date-fns';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { CalendarIcon, Users, Clock, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { getEnrolledStudents } from '@/utils/attendanceUtils';
import { formatClassDisplay } from '@/utils/classUtils';
import { Class } from '@/types/Class';
import { AttendanceRecord } from '@/types/Attendance';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

export function StaffAttendance() {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const { profile: staff } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch staff's classes
  const { data: classes, isLoading: classesLoading } = useQuery({
    queryKey: ['staff-classes', staff?.id],
    queryFn: async () => {
      if (!staff?.id || !staff?.gym_id) {
        throw new Error('Staff information not available');
      }

      const { data, error } = await supabase
        .from('classes')
        .select('*')
        .eq('instructor', staff.id)
        .eq('gym_id', staff.gym_id);

      if (error) {
        console.error('Error fetching classes:', error);
        throw error;
      }

      return data as Class[];
    },
    enabled: !!staff?.id && !!staff?.gym_id,
  });

  // Fetch enrolled students for selected class
  const { data: enrolledStudents, isLoading: studentsLoading, refetch: refetchStudents } = useQuery({
    queryKey: ['enrolled-students', selectedClassId],
    queryFn: () => getEnrolledStudents(supabase, selectedClassId),
    enabled: !!selectedClassId,
  });

  // Fetch attendance records for selected date and class
  const { data: fetchedAttendance, isLoading: attendanceLoading } = useQuery({
    queryKey: ['attendance-records', selectedClassId, selectedDate?.toISOString().split('T')[0]],
    queryFn: async () => {
      if (!selectedClassId || !selectedDate || !staff?.gym_id) return [];

      const formattedDate = format(selectedDate, 'yyyy-MM-dd');
      const { data, error } = await supabase
        .from('attendance')
        .select('*')
        .eq('class_id', selectedClassId)
        .eq('date', formattedDate)
        .eq('gym_id', staff.gym_id);

      if (error) {
        console.error('Error fetching attendance:', error);
        throw error;
      }

      return data as AttendanceRecord[];
    },
    enabled: !!selectedClassId && !!selectedDate && !!staff?.gym_id,
  });

  // Update local attendance records when fetched data changes
  useEffect(() => {
    if (fetchedAttendance) {
      setAttendanceRecords(fetchedAttendance);
    }
  }, [fetchedAttendance]);

  // Attendance mutation
  const attendanceMutation = useMutation({
    mutationFn: async ({ studentId, status }: { studentId: string; status: 'present' | 'absent' }) => {
      if (!selectedClassId || !selectedDate || !staff?.gym_id) {
        throw new Error('Missing required information');
      }

      const formattedDate = format(selectedDate, 'yyyy-MM-dd');
      
      // Check if record already exists
      const existingRecord = attendanceRecords.find(
        record => record.student_id === studentId && record.class_id === selectedClassId && record.date === formattedDate
      );

      if (existingRecord) {
        // Update existing record
        const { error } = await supabase
          .from('attendance')
          .update({ status, present: status === 'present' })
          .eq('id', existingRecord.id);

        if (error) throw error;

        return { ...existingRecord, status, present: status === 'present' };
      } else {
        // Create new record
        const { data, error } = await supabase
          .from('attendance')
          .insert({
            class_id: selectedClassId,
            student_id: studentId,
            date: formattedDate,
            status,
            present: status === 'present',
            gym_id: staff.gym_id,
          })
          .select()
          .single();

        if (error) throw error;
        return data as AttendanceRecord;
      }
    },
    onSuccess: (updatedRecord) => {
      // Update local state
      setAttendanceRecords(prev => {
        const existingIndex = prev.findIndex(record => 
          record.student_id === updatedRecord.student_id && 
          record.class_id === updatedRecord.class_id && 
          record.date === updatedRecord.date
        );

        if (existingIndex >= 0) {
          const newRecords = [...prev];
          newRecords[existingIndex] = updatedRecord;
          return newRecords;
        } else {
          return [...prev, updatedRecord];
        }
      });

      toast({
        title: "Success",
        description: "Attendance updated successfully",
      });

      // Invalidate queries to ensure data consistency
      queryClient.invalidateQueries({ queryKey: ['attendance-records'] });
    },
    onError: (error: any) => {
      console.error('Error updating attendance:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to update attendance",
        variant: "destructive",
      });
    },
  });

  // Helper function to check if student is present
  const isStudentPresent = (studentId: string): boolean => {
    if (!selectedDate || !selectedClassId) return false;
    
    const formattedDate = format(selectedDate, 'yyyy-MM-dd');
    const record = attendanceRecords.find(
      r => r.student_id === studentId && r.class_id === selectedClassId && r.date === formattedDate
    );
    
    return record?.status === 'present';
  };

  // Handle attendance toggle
  const handleAttendanceToggle = (studentId: string, isPresent: boolean) => {
    attendanceMutation.mutate({
      studentId,
      status: isPresent ? 'present' : 'absent'
    });
  };

  // Get selected class details
  const selectedClass = classes?.find(cls => cls.id === selectedClassId);

  // Calculate attendance stats
  const totalStudents = enrolledStudents?.length || 0;
  const presentCount = attendanceRecords.filter(record => record.status === 'present').length;
  const attendanceRate = totalStudents > 0 ? Math.round((presentCount / totalStudents) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-4">
        <div className="flex items-center gap-2">
          <Users className="h-6 w-6 text-primary" />
          <h2 className="text-2xl font-bold">Staff Attendance</h2>
        </div>
        <p className="text-muted-foreground">
          Mark attendance for your assigned classes and track student participation.
        </p>
      </div>

      {/* Controls Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Select Date & Class
          </CardTitle>
          <CardDescription>
            Choose a date and one of your assigned classes to mark attendance.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Date Picker */}
            <div className="space-y-2">
              <Label htmlFor="date-picker">Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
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
                    onSelect={(date) => date && setSelectedDate(date)}
                    disabled={(date) => date > new Date() || date < new Date('2023-01-01')}
                    initialFocus
                    className="p-3 pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>

            {/* Class Selector */}
            <div className="space-y-2">
              <Label htmlFor="class-select">Class</Label>
              <Select value={selectedClassId} onValueChange={setSelectedClassId}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={classesLoading ? "Loading classes..." : "Select a class"} />
                </SelectTrigger>
                <SelectContent>
                  {classesLoading ? (
                    <SelectItem value="loading" disabled>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Loading classes...
                    </SelectItem>
                  ) : classes && classes.length > 0 ? (
                    classes.map((cls) => (
                      <SelectItem key={cls.id} value={cls.id}>
                        {formatClassDisplay(cls)}
                      </SelectItem>
                    ))
                  ) : (
                    <SelectItem value="no-classes" disabled>
                      No classes assigned
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Class Info */}
          {selectedClass && (
            <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
              <div className="flex-1">
                <p className="font-medium">{selectedClass.name}</p>
                <p className="text-sm text-muted-foreground">
                  {selectedClass.day_of_week} • {selectedClass.start_time} - {selectedClass.end_time}
                </p>
              </div>
              <Badge variant="secondary">
                Max {selectedClass.max_students} students
              </Badge>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Attendance Section */}
      {selectedClassId && selectedDate && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5" />
                  Mark Attendance
                </CardTitle>
                <CardDescription>
                  {format(selectedDate, 'EEEE, MMMM d, yyyy')} • {selectedClass?.name}
                </CardDescription>
              </div>
              {totalStudents > 0 && (
                <div className="text-right">
                  <div className="text-2xl font-bold text-primary">{attendanceRate}%</div>
                  <div className="text-sm text-muted-foreground">
                    {presentCount} of {totalStudents} present
                  </div>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <Separator className="mb-4" />
            
            {studentsLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin mr-2" />
                <span>Loading students...</span>
              </div>
            ) : enrolledStudents && enrolledStudents.length > 0 ? (
              <div className="space-y-3">
                {enrolledStudents.map((student) => (
                  <div
                    key={student.id}
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center space-x-3">
                      <Checkbox
                        id={`student-${student.id}`}
                        checked={isStudentPresent(student.id)}
                        onCheckedChange={(checked) => 
                          handleAttendanceToggle(student.id, checked as boolean)
                        }
                        disabled={attendanceMutation.isPending}
                      />
                      <Avatar className="h-8 w-8">
                        <AvatarImage 
                          src={student.avatar_url || ''} 
                          alt={`${student.name} profile`}
                        />
                        <AvatarFallback className="text-xs">
                          {student.name.split(' ').map((n: string) => n[0]).join('').slice(0, 2)}
                        </AvatarFallback>
                      </Avatar>
                      <Label 
                        htmlFor={`student-${student.id}`}
                        className="text-sm font-medium cursor-pointer"
                      >
                        {student.name}
                      </Label>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {attendanceMutation.isPending && (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      )}
                      <Badge 
                        variant={isStudentPresent(student.id) ? "default" : "secondary"}
                        className={cn(
                          "text-xs",
                          isStudentPresent(student.id) 
                            ? "bg-green-100 text-green-800 border-green-200" 
                            : "bg-gray-100 text-gray-600 border-gray-200"
                        )}
                      >
                        {isStudentPresent(student.id) ? "Present" : "Absent"}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="font-medium text-lg mb-2">No Students Enrolled</h3>
                <p className="text-muted-foreground">
                  There are currently no students enrolled in this class.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {!selectedClassId && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Users className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="font-medium text-lg mb-2">Select a Class</h3>
            <p className="text-muted-foreground">
              Choose a date and class above to start marking attendance for your students.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default StaffAttendance;
