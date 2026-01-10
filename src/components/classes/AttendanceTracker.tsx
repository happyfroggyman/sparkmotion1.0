import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { 
  Calendar, 
  ClipboardCheck, 
  Search, 
  Check, 
  X, 
  Info, 
  BarChart4,
  Users,
  CalendarPlus
} from 'lucide-react';
import { format, parseISO, addDays } from 'date-fns';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Dialog, 
  DialogContent,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Class } from '@/types/Class';
import { StudentAttendanceSearch } from './StudentAttendanceSearch';
import { MakeupClassesManager } from './MakeupClassesManager';

interface Student {
  id: string;
  first_name: string;
  last_name: string;
  skill_level?: string;
  avatar_url?: string;
}

interface Attendance {
  id: string;
  class_id: string;
  student_id: string;
  date: string;
  status: 'present' | 'absent' | 'late' | 'excused';
  notes?: string;
  created_at?: string;
}

interface ClassSession {
  id: string;
  class_id: string;
  date: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  notes?: string;
  created_at?: string;
}

export function AttendanceTracker() {
  const [selectedClass, setSelectedClass] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [searchQuery, setSearchQuery] = useState('');
  const [showStatsDialog, setShowStatsDialog] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('daily');

  const { toast } = useToast();
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const gymId = profile?.gym_id;

  // Fetch gym settings for makeup system
  const { data: gymSettings } = useQuery({
    queryKey: ['gym-makeup-settings', gymId],
    queryFn: async () => {
      if (!gymId) return null;
      const { data, error } = await supabase
        .from('gyms')
        .select('makeup_system_enabled, makeup_expiration_days, max_makeups_per_month')
        .eq('id', gymId)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!gymId
  });
  
  const { data: classes, isLoading: classesLoading } = useQuery({
    queryKey: ['classes'],
    queryFn: async () => {
      const { data, error } = await supabase.from('classes').select('*');
      if (error) throw error;
      
      return (data as unknown) as Class[];
    }
  });
  
  // Query to get enrolled students for the selected class
  const { data: enrolledStudentIds, isLoading: enrollmentsLoading } = useQuery({
    queryKey: ['enrollments', selectedClass],
    queryFn: async () => {
      if (!selectedClass) return [];
      
      console.log('Fetching enrollments for class:', selectedClass);
      const { data, error } = await supabase
        .from('enrollments')
        .select('student_id')
        .eq('class_id', selectedClass);
        
      if (error) {
        console.error("Error fetching enrollments:", error);
        throw error;
      }
      
      const studentIds = data.map(enrollment => enrollment.student_id);
      console.log('Enrolled student IDs:', studentIds);
      return studentIds;
    },
    enabled: !!selectedClass
  });
  
  // Query to get student details based on enrollment
  const { data: students, isLoading: studentsLoading } = useQuery({
    queryKey: ['students', enrolledStudentIds],
    queryFn: async () => {
      if (!enrolledStudentIds || enrolledStudentIds.length === 0) return [];
      
      console.log('Fetching student details for enrolled students');
      const { data, error } = await supabase
        .from('students')
        .select('id, first_name, last_name, skill_level, avatar_url')
        .in('id', enrolledStudentIds)
        .order('last_name');
        
      if (error) {
        console.error("Error fetching students:", error);
        throw error;
      }
      
      console.log('Fetched enrolled students:', data);
      return data as Student[];
    },
    enabled: !!enrolledStudentIds && enrolledStudentIds.length > 0
  });
  
  const { data: attendance, isLoading: attendanceLoading } = useQuery({
    queryKey: ['attendance', selectedClass, selectedDate],
    queryFn: async () => {
      if (!selectedClass) return [];
      
      const { data, error } = await supabase
        .from('attendance')
        .select('*')
        .eq('class_id', selectedClass)
        .eq('date', selectedDate);
        
      if (error) {
        console.error("Error fetching attendance:", error);
        throw error;
      }
      
      return data as Attendance[];
    },
    enabled: !!selectedClass && !!selectedDate
  });
  
  const { data: classSession, isLoading: sessionLoading } = useQuery({
    queryKey: ['class_session', selectedClass, selectedDate],
    queryFn: async () => {
      if (!selectedClass) return null;
      
      const { data, error } = await supabase
        .from('class_sessions')
        .select('*')
        .eq('class_id', selectedClass)
        .eq('date', selectedDate)
        .maybeSingle();
        
      if (error) {
        console.error("Error fetching class session:", error);
        return null;
      }
      
      if (!data) {
        const newSession = {
          class_id: selectedClass,
          date: selectedDate,
          status: 'scheduled' as const
        };
        
        const { data: createdSession, error: createError } = await supabase
          .from('class_sessions')
          .insert([newSession])
          .select()
          .single();
          
        if (createError) {
          console.error("Error creating class session:", createError);
          return null;
        }
        
        return createdSession as ClassSession;
      }
      
      return data as ClassSession;
    },
    enabled: !!selectedClass && !!selectedDate
  });
  
  const updateAttendanceMutation = useMutation({
    mutationFn: async (attendanceData: {
      class_id: string;
      student_id: string;
      date: string;
      status: 'present' | 'absent' | 'late' | 'excused';
      notes?: string;
    }) => {
      const { data: existingRecord, error: checkError } = await supabase
        .from('attendance')
        .select('id')
        .eq('class_id', attendanceData.class_id)
        .eq('student_id', attendanceData.student_id)
        .eq('date', attendanceData.date)
        .maybeSingle();
        
      if (checkError) {
        console.error("Error checking attendance record:", checkError);
        throw checkError;
      }
      
      let attendanceId: string;
      
      if (existingRecord) {
        const { error } = await supabase
          .from('attendance')
          .update({ status: attendanceData.status, notes: attendanceData.notes })
          .eq('id', existingRecord.id);
          
        if (error) {
          console.error("Error updating attendance:", error);
          throw error;
        }
        attendanceId = existingRecord.id;
      } else {
        const { data: newRecord, error } = await supabase
          .from('attendance')
          .insert([{
            class_id: attendanceData.class_id,
            student_id: attendanceData.student_id,
            date: attendanceData.date,
            status: attendanceData.status,
            notes: attendanceData.notes,
            gym_id: gymId,
            present: attendanceData.status === 'present'
          }])
          .select('id')
          .single();
          
        if (error) {
          console.error("Error creating attendance:", error);
          throw error;
        }
        attendanceId = newRecord.id;
      }

      // Auto-create makeup credit if makeup system is enabled and student is absent/excused
      if (
        gymSettings?.makeup_system_enabled && 
        (attendanceData.status === 'absent' || attendanceData.status === 'excused')
      ) {
        // Check if makeup credit already exists for this attendance
        const { data: existingMakeup } = await supabase
          .from('makeup_classes')
          .select('id')
          .eq('student_id', attendanceData.student_id)
          .eq('original_class_id', attendanceData.class_id)
          .eq('original_date', attendanceData.date)
          .maybeSingle();

        if (!existingMakeup) {
          // Check monthly limit
          const startOfMonth = new Date();
          startOfMonth.setDate(1);
          startOfMonth.setHours(0, 0, 0, 0);
          
          const { count } = await supabase
            .from('makeup_classes')
            .select('*', { count: 'exact', head: true })
            .eq('student_id', attendanceData.student_id)
            .eq('gym_id', gymId)
            .gte('created_at', startOfMonth.toISOString());

          const maxMakeups = gymSettings.max_makeups_per_month || 2;
          
          if ((count || 0) < maxMakeups) {
            const expirationDays = gymSettings.makeup_expiration_days || 30;
            const expiresAt = addDays(new Date(), expirationDays);
            
            await supabase.from('makeup_classes').insert({
              gym_id: gymId,
              student_id: attendanceData.student_id,
              original_class_id: attendanceData.class_id,
              original_attendance_id: attendanceId,
              original_date: attendanceData.date,
              status: 'available',
              expires_at: format(expiresAt, 'yyyy-MM-dd'),
              created_by: profile?.id,
            });
          }
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attendance', selectedClass, selectedDate] });
      queryClient.invalidateQueries({ queryKey: ['makeup-classes'] });
      toast({
        title: "Attendance updated",
        description: "Student attendance has been recorded",
      });
    },
    onError: () => {
      toast({
        title: "Error updating attendance",
        description: "There was a problem recording attendance",
        variant: "destructive",
      });
    }
  });
  
  const updateSessionMutation = useMutation({
    mutationFn: async ({ id, status, notes }: { id: string, status: ClassSession['status'], notes?: string }) => {
      const { error } = await supabase
        .from('class_sessions')
        .update({ status, notes })
        .eq('id', id);
        
      if (error) {
        console.error("Error updating class session:", error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['class_session', selectedClass, selectedDate] });
      toast({
        title: "Class session updated",
        description: "Class session status has been updated",
      });
    },
    onError: () => {
      toast({
        title: "Error updating class session",
        description: "There was a problem updating the class session",
        variant: "destructive",
      });
    }
  });
  
  const getStudentAttendance = (studentId: string) => {
    if (!attendance) return null;
    return attendance.find(a => a.student_id === studentId);
  };
  
  const handleAttendanceChange = (studentId: string, status: Attendance['status']) => {
    if (!selectedClass || !selectedDate) return;
    
    updateAttendanceMutation.mutate({
      class_id: selectedClass,
      student_id: studentId,
      date: selectedDate,
      status
    });
  };
  
  const handleSessionStatusChange = (status: ClassSession['status']) => {
    if (!classSession) return;
    
    updateSessionMutation.mutate({
      id: classSession.id,
      status
    });
  };
  
  const filteredStudents = students?.filter(student => {
    if (!searchQuery) return true;
    
    const fullName = `${student.first_name} ${student.last_name}`.toLowerCase();
    return fullName.includes(searchQuery.toLowerCase());
  }) || [];
  
  const markAllPresent = () => {
    if (!selectedClass || !selectedDate || !students) return;
    
    students.forEach(student => {
      updateAttendanceMutation.mutate({
        class_id: selectedClass,
        student_id: student.id,
        date: selectedDate,
        status: 'present'
      });
    });
  };
  
  const isLoading = classesLoading || enrollmentsLoading || studentsLoading || sessionLoading || attendanceLoading;

  // Helper function to get initials from student name for avatar fallback
  const getStudentInitials = (firstName: string, lastName: string): string => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  return (
    <div className="space-y-4">
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="mb-4">
          <TabsTrigger value="daily" className="flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4" />
            Daily Attendance
          </TabsTrigger>
          <TabsTrigger value="lookup" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Student Lookup
          </TabsTrigger>
          <TabsTrigger value="makeups" className="flex items-center gap-2">
            <CalendarPlus className="h-4 w-4" />
            Makeup Classes
          </TabsTrigger>
        </TabsList>

        <TabsContent value="daily">
          {isLoading ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <Skeleton className="h-10" />
                <Skeleton className="h-10" />
                <Skeleton className="h-10" />
              </div>
              
              <Skeleton className="h-10 w-full mb-4" />
              
              {Array(5).fill(0).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full mb-2" />
              ))}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                <div>
                  <Label htmlFor="class-select">Select Class</Label>
                  <Select 
                    value={selectedClass || ''} 
                    onValueChange={setSelectedClass}
                  >
                    <SelectTrigger id="class-select">
                      <SelectValue placeholder="Select a class" />
                    </SelectTrigger>
                    <SelectContent>
                      {classes?.map((cls) => (
                        <SelectItem key={cls.id} value={cls.id}>
                          {cls.name || cls.title} ({format(parseISO(`2023-01-01T${cls.start_time}`), 'h:mm a')})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="date-select">Date</Label>
                  <Input 
                    id="date-select" 
                    type="date" 
                    value={selectedDate} 
                    onChange={(e) => setSelectedDate(e.target.value)} 
                  />
                </div>
                
                <div className="flex items-end gap-2">
                  <Button 
                    variant="outline" 
                    className="flex items-center gap-2"
                    onClick={() => setShowStatsDialog(true)}
                  >
                    <BarChart4 className="h-4 w-4" />
                    <span>Attendance Stats</span>
                  </Button>
                </div>
              </div>
              
              {selectedClass ? (
                <>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Input
                        placeholder="Search students..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-64"
                        startIcon={<Search className="h-4 w-4" />}
                      />
                    </div>
                    
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm text-muted-foreground mr-2">Session Status:</span>
                      
                      {classSession && (
                        <>
                          <Badge 
                            variant={classSession.status === 'scheduled' ? 'default' : 'outline'}
                            className="cursor-pointer"
                            onClick={() => handleSessionStatusChange('scheduled')}
                          >
                            Scheduled
                          </Badge>
                          <Badge 
                            variant={classSession.status === 'completed' ? 'default' : 'outline'}
                            className="cursor-pointer"
                            onClick={() => handleSessionStatusChange('completed')}
                          >
                            Completed
                          </Badge>
                          <Badge 
                            variant={classSession.status === 'cancelled' ? 'destructive' : 'outline'}
                            className="cursor-pointer"
                            onClick={() => handleSessionStatusChange('cancelled')}
                          >
                            Cancelled
                          </Badge>
                        </>
                      )}
                      
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="ml-2"
                        onClick={markAllPresent}
                        disabled={!filteredStudents.length}
                      >
                        Mark All Present
                      </Button>
                    </div>
                  </div>
                  
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <span>Student Attendance</span>
                        <Badge>
                          {attendance?.filter(a => a.status === 'present').length || 0} / {filteredStudents.length || 0} Present
                        </Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {filteredStudents && filteredStudents.length > 0 ? (
                        <ScrollArea className="h-[400px]">
                          <div className="space-y-2">
                            {filteredStudents.map((student) => {
                              const studentAttendance = getStudentAttendance(student.id);
                              
                              return (
                                <div 
                                  key={student.id} 
                                  className="p-3 border rounded-md flex flex-col sm:flex-row justify-between gap-4"
                                >
                                  <div className="flex items-center gap-3">
                                    <Avatar className="h-10 w-10 border">
                                      {student.avatar_url ? (
                                        <AvatarImage 
                                          src={student.avatar_url} 
                                          alt={`${student.first_name} ${student.last_name}`} 
                                        />
                                      ) : (
                                        <AvatarFallback className="bg-muted">
                                          {getStudentInitials(student.first_name, student.last_name)}
                                        </AvatarFallback>
                                      )}
                                    </Avatar>
                                    <div>
                                      <div className="font-medium">
                                        {student.first_name} {student.last_name}
                                      </div>
                                      {student.skill_level && (
                                        <div className="text-xs text-muted-foreground">
                                          Skill Level: {student.skill_level}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                  
                                  <RadioGroup 
                                    className="flex items-center space-x-3"
                                    value={studentAttendance?.status || ''}
                                    onValueChange={(value) => handleAttendanceChange(
                                      student.id, 
                                      value as 'present' | 'absent' | 'late' | 'excused'
                                    )}
                                  >
                                    <TooltipProvider>
                                      <div className="flex flex-col items-center">
                                        <Tooltip>
                                          <TooltipTrigger asChild>
                                            <div className="flex items-center space-x-1">
                                              <RadioGroupItem 
                                                id={`present-${student.id}`} 
                                                value="present" 
                                                className="sr-only"
                                              />
                                              <Label 
                                                htmlFor={`present-${student.id}`}
                                                className={`cursor-pointer rounded-md p-1.5 px-2 flex items-center gap-1 ${
                                                  studentAttendance?.status === 'present' 
                                                    ? 'bg-green-100 text-green-700 border border-green-300' 
                                                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                                                }`}
                                              >
                                                <Check className="h-4 w-4" />
                                                <span className="text-xs font-medium">Present</span>
                                              </Label>
                                            </div>
                                          </TooltipTrigger>
                                          <TooltipContent side="bottom">
                                            <p>Mark student as present</p>
                                          </TooltipContent>
                                        </Tooltip>
                                      </div>
                                      
                                      <div className="flex flex-col items-center">
                                        <Tooltip>
                                          <TooltipTrigger asChild>
                                            <div className="flex items-center space-x-1">
                                              <RadioGroupItem 
                                                id={`absent-${student.id}`} 
                                                value="absent" 
                                                className="sr-only"
                                              />
                                              <Label 
                                                htmlFor={`absent-${student.id}`}
                                                className={`cursor-pointer rounded-md p-1.5 px-2 flex items-center gap-1 ${
                                                  studentAttendance?.status === 'absent' 
                                                    ? 'bg-red-100 text-red-700 border border-red-300' 
                                                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                                                }`}
                                              >
                                                <X className="h-4 w-4" />
                                                <span className="text-xs font-medium">Absent</span>
                                              </Label>
                                            </div>
                                          </TooltipTrigger>
                                          <TooltipContent side="bottom">
                                            <p>Mark student as absent (unexcused)</p>
                                          </TooltipContent>
                                        </Tooltip>
                                      </div>
                                      
                                      <div className="flex flex-col items-center">
                                        <Tooltip>
                                          <TooltipTrigger asChild>
                                            <div className="flex items-center space-x-1">
                                              <RadioGroupItem 
                                                id={`late-${student.id}`} 
                                                value="late" 
                                                className="sr-only"
                                              />
                                              <Label 
                                                htmlFor={`late-${student.id}`}
                                                className={`cursor-pointer rounded-md p-1.5 px-2 flex items-center gap-1 ${
                                                  studentAttendance?.status === 'late' 
                                                    ? 'bg-orange-100 text-orange-700 border border-orange-300' 
                                                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                                                }`}
                                              >
                                                <Info className="h-4 w-4" />
                                                <span className="text-xs font-medium">Late</span>
                                              </Label>
                                            </div>
                                          </TooltipTrigger>
                                          <TooltipContent side="bottom">
                                            <p>Mark student as late to class</p>
                                          </TooltipContent>
                                        </Tooltip>
                                      </div>
                                      
                                      <div className="flex flex-col items-center">
                                        <Tooltip>
                                          <TooltipTrigger asChild>
                                            <div className="flex items-center space-x-1">
                                              <RadioGroupItem 
                                                id={`excused-${student.id}`} 
                                                value="excused" 
                                                className="sr-only"
                                              />
                                              <Label 
                                                htmlFor={`excused-${student.id}`}
                                                className={`cursor-pointer rounded-md p-1.5 px-2 flex items-center gap-1 ${
                                                  studentAttendance?.status === 'excused' 
                                                    ? 'bg-blue-100 text-blue-700 border border-blue-300' 
                                                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                                                }`}
                                              >
                                                <ClipboardCheck className="h-4 w-4" />
                                                <span className="text-xs font-medium">Excused</span>
                                              </Label>
                                            </div>
                                          </TooltipTrigger>
                                          <TooltipContent side="bottom">
                                            <p>Mark student as excused absence</p>
                                          </TooltipContent>
                                        </Tooltip>
                                      </div>
                                    </TooltipProvider>
                                  </RadioGroup>
                                </div>
                              );
                            })}
                          </div>
                        </ScrollArea>
                      ) : (
                        <div className="text-center py-10 text-muted-foreground">
                          {searchQuery ? "No students match your search" : "No students enrolled in this class"}
                        </div>
                      )}
                    </CardContent>
                    <CardFooter className="border-t pt-4 flex justify-between">
                      <div className="flex gap-2 items-center text-sm">
                        <div className="flex items-center">
                          <div className="w-3 h-3 rounded-full bg-green-500 mr-1"></div>
                          <span>Present</span>
                        </div>
                        <div className="flex items-center">
                          <div className="w-3 h-3 rounded-full bg-red-500 mr-1"></div>
                          <span>Absent</span>
                        </div>
                        <div className="flex items-center">
                          <div className="w-3 h-3 rounded-full bg-orange-500 mr-1"></div>
                          <span>Late</span>
                        </div>
                        <div className="flex items-center">
                          <div className="w-3 h-3 rounded-full bg-blue-500 mr-1"></div>
                          <span>Excused</span>
                        </div>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Last updated: {format(new Date(), 'MM/dd/yyyy h:mm a')}
                      </div>
                    </CardFooter>
                  </Card>
                </>
              ) : (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-10 text-center">
                    <Calendar className="h-10 w-10 text-muted-foreground mb-4" />
                    <h3 className="text-lg font-medium mb-2">No Class Selected</h3>
                    <p className="text-sm text-muted-foreground">
                      Please select a class to view and track attendance.
                    </p>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </TabsContent>

        <TabsContent value="lookup">
          <StudentAttendanceSearch />
        </TabsContent>

        <TabsContent value="makeups">
          <MakeupClassesManager />
        </TabsContent>
      </Tabs>
      
      <Dialog open={showStatsDialog} onOpenChange={setShowStatsDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Attendance Statistics</DialogTitle>
          </DialogHeader>
          
          <div className="py-4">
            <div className="grid grid-cols-2 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Attendance Rate</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">85%</div>
                  <p className="text-xs text-muted-foreground">Last 30 days</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Most Attended Class</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-lg font-bold">Advanced Beam</div>
                  <p className="text-xs text-muted-foreground">92% attendance</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Total Students</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{students?.length || 0}</div>
                  <p className="text-xs text-muted-foreground">Active enrollments</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Cancelled Classes</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">2</div>
                  <p className="text-xs text-muted-foreground">Last 30 days</p>
                </CardContent>
              </Card>
            </div>
            
            <div className="mt-6">
              <h4 className="text-sm font-medium mb-2">Top Attending Students</h4>
              <div className="space-y-2">
                {students?.slice(0, 3).map((student) => (
                  <div key={student.id} className="flex justify-between p-2 border rounded-md">
                    <span>{student.first_name} {student.last_name}</span>
                    <Badge variant="outline">100%</Badge>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
