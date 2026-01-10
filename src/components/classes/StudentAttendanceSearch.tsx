import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { 
  Search, 
  User, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  AlertCircle,
  TrendingUp,
  Calendar
} from 'lucide-react';
import { format, subDays, startOfMonth } from 'date-fns';
import { getAvatarUrlWithFallback, handleAvatarError } from '@/utils/avatarUtils';

interface Student {
  id: string;
  first_name: string;
  last_name: string;
  avatar_url?: string;
}

interface AttendanceRecord {
  id: string;
  class_id: string;
  student_id: string;
  date: string;
  status: string;
  classes?: {
    name: string;
  };
}

type DateRange = 'thisMonth' | 'last30' | 'last90' | 'allTime';

export function StudentAttendanceSearch() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [dateRange, setDateRange] = useState<DateRange>('last30');
  const [popoverOpen, setPopoverOpen] = useState(false);
  
  const { profile } = useAuth();
  const gymId = profile?.gym_id;

  // Fetch all students for search
  const { data: students, isLoading: studentsLoading } = useQuery({
    queryKey: ['all-students', gymId],
    queryFn: async () => {
      if (!gymId) return [];
      const { data, error } = await supabase
        .from('students')
        .select('id, first_name, last_name, avatar_url')
        .eq('gym_id', gymId)
        .order('last_name');
      if (error) throw error;
      return data as Student[];
    },
    enabled: !!gymId
  });

  // Get date range filter
  const getDateFilter = () => {
    const now = new Date();
    switch (dateRange) {
      case 'thisMonth':
        return format(startOfMonth(now), 'yyyy-MM-dd');
      case 'last30':
        return format(subDays(now, 30), 'yyyy-MM-dd');
      case 'last90':
        return format(subDays(now, 90), 'yyyy-MM-dd');
      case 'allTime':
        return '2000-01-01';
      default:
        return format(subDays(now, 30), 'yyyy-MM-dd');
    }
  };

  // Fetch attendance for selected student
  const { data: attendanceRecords, isLoading: attendanceLoading } = useQuery({
    queryKey: ['student-attendance', selectedStudent?.id, dateRange],
    queryFn: async () => {
      if (!selectedStudent) return [];
      const { data, error } = await supabase
        .from('attendance')
        .select(`
          id,
          class_id,
          student_id,
          date,
          status,
          classes (name)
        `)
        .eq('student_id', selectedStudent.id)
        .gte('date', getDateFilter())
        .order('date', { ascending: false });
      if (error) throw error;
      return data as AttendanceRecord[];
    },
    enabled: !!selectedStudent
  });

  // Filter students based on search
  const filteredStudents = students?.filter(student => {
    if (!searchQuery) return true;
    const fullName = `${student.first_name} ${student.last_name}`.toLowerCase();
    return fullName.includes(searchQuery.toLowerCase());
  }) || [];

  // Sync popover open state with search results
  useEffect(() => {
    setPopoverOpen(searchQuery.length > 0 && filteredStudents.length > 0);
  }, [searchQuery, filteredStudents.length]);

  // Calculate attendance statistics
  const attendanceStats = {
    total: attendanceRecords?.length || 0,
    present: attendanceRecords?.filter(r => r.status === 'present').length || 0,
    absent: attendanceRecords?.filter(r => r.status === 'absent').length || 0,
    late: attendanceRecords?.filter(r => r.status === 'late').length || 0,
    excused: attendanceRecords?.filter(r => r.status === 'excused').length || 0,
  };
  
  const attendanceRate = attendanceStats.total > 0 
    ? Math.round((attendanceStats.present / attendanceStats.total) * 100) 
    : 0;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'present':
        return <Badge className="bg-green-500/10 text-green-600 border-green-200"><CheckCircle2 className="h-3 w-3 mr-1" /> Present</Badge>;
      case 'absent':
        return <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" /> Absent</Badge>;
      case 'late':
        return <Badge className="bg-yellow-500/10 text-yellow-600 border-yellow-200"><Clock className="h-3 w-3 mr-1" /> Late</Badge>;
      case 'excused':
        return <Badge variant="secondary"><AlertCircle className="h-3 w-3 mr-1" /> Excused</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getStudentInitials = (firstName: string, lastName: string): string => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            Student Attendance Lookup
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Search Student</Label>
              <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                <PopoverTrigger asChild>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Type to search students..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </PopoverTrigger>
                <PopoverContent 
                  className="w-[--radix-popover-trigger-width] p-0" 
                  align="start" 
                  sideOffset={4}
                  onOpenAutoFocus={(e) => e.preventDefault()}
                >
                  <ScrollArea className="max-h-64">
                    <div className="p-2 space-y-1">
                      {filteredStudents.slice(0, 10).map((student) => (
                        <div
                          key={student.id}
                          className="flex items-center gap-3 p-2 rounded-md hover:bg-muted cursor-pointer"
                          onClick={() => {
                            setSelectedStudent(student);
                            setSearchQuery('');
                            setPopoverOpen(false);
                          }}
                        >
                          <Avatar className="h-8 w-8">
                            <AvatarImage 
                              src={getAvatarUrlWithFallback(student.avatar_url, `${student.first_name} ${student.last_name}`)} 
                              onError={(e) => handleAvatarError(e, `${student.first_name} ${student.last_name}`)}
                            />
                            <AvatarFallback className="text-xs">
                              {getStudentInitials(student.first_name, student.last_name)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-sm">
                            {student.first_name} {student.last_name}
                          </span>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </PopoverContent>
              </Popover>
            </div>
            
            <div className="space-y-2">
              <Label>Date Range</Label>
              <Select value={dateRange} onValueChange={(v) => setDateRange(v as DateRange)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="thisMonth">This Month</SelectItem>
                  <SelectItem value="last30">Last 30 Days</SelectItem>
                  <SelectItem value="last90">Last 90 Days</SelectItem>
                  <SelectItem value="allTime">All Time</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {selectedStudent && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Avatar className="h-12 w-12">
                  <AvatarImage 
                    src={getAvatarUrlWithFallback(selectedStudent.avatar_url, `${selectedStudent.first_name} ${selectedStudent.last_name}`)} 
                    onError={(e) => handleAvatarError(e, `${selectedStudent.first_name} ${selectedStudent.last_name}`)}
                  />
                  <AvatarFallback>
                    {getStudentInitials(selectedStudent.first_name, selectedStudent.last_name)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <CardTitle>{selectedStudent.first_name} {selectedStudent.last_name}</CardTitle>
                  <p className="text-sm text-muted-foreground">Attendance Summary</p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedStudent(null)}
                className="text-muted-foreground hover:text-foreground"
              >
                <XCircle className="h-5 w-5" />
              </button>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {attendanceLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-32 w-full" />
              </div>
            ) : (
              <>
                {/* Stats Grid */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  <div className="p-4 rounded-lg bg-muted/50 text-center">
                    <div className="text-2xl font-bold">{attendanceStats.total}</div>
                    <div className="text-xs text-muted-foreground">Total Classes</div>
                  </div>
                  <div className="p-4 rounded-lg bg-green-500/10 text-center">
                    <div className="text-2xl font-bold text-green-600">{attendanceStats.present}</div>
                    <div className="text-xs text-muted-foreground">Present</div>
                  </div>
                  <div className="p-4 rounded-lg bg-red-500/10 text-center">
                    <div className="text-2xl font-bold text-red-600">{attendanceStats.absent}</div>
                    <div className="text-xs text-muted-foreground">Absent</div>
                  </div>
                  <div className="p-4 rounded-lg bg-yellow-500/10 text-center">
                    <div className="text-2xl font-bold text-yellow-600">{attendanceStats.late}</div>
                    <div className="text-xs text-muted-foreground">Late</div>
                  </div>
                  <div className="p-4 rounded-lg bg-blue-500/10 text-center">
                    <div className="text-2xl font-bold text-blue-600">{attendanceStats.excused}</div>
                    <div className="text-xs text-muted-foreground">Excused</div>
                  </div>
                </div>

                {/* Attendance Rate */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium flex items-center gap-2">
                      <TrendingUp className="h-4 w-4" />
                      Attendance Rate
                    </span>
                    <span className="text-sm font-bold">{attendanceRate}%</span>
                  </div>
                  <Progress value={attendanceRate} className="h-2" />
                </div>

                {/* Recent Records */}
                <div className="space-y-2">
                  <h4 className="text-sm font-medium flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    Recent Attendance
                  </h4>
                  <ScrollArea className="h-64">
                    <div className="space-y-2">
                      {attendanceRecords && attendanceRecords.length > 0 ? (
                        attendanceRecords.map((record) => (
                          <div 
                            key={record.id} 
                            className="flex items-center justify-between p-3 rounded-lg border"
                          >
                            <div>
                              <div className="font-medium text-sm">
                                {record.classes?.name || 'Unknown Class'}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {format(new Date(record.date), 'MMM d, yyyy')}
                              </div>
                            </div>
                            {getStatusBadge(record.status)}
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-8 text-muted-foreground">
                          <User className="h-8 w-8 mx-auto mb-2 opacity-50" />
                          <p>No attendance records found</p>
                        </div>
                      )}
                    </div>
                  </ScrollArea>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {!selectedStudent && (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <User className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Search for a student to view their attendance history</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
