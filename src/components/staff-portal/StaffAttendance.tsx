
import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { format, parse, startOfToday } from 'date-fns';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle,
  CardDescription,
  CardFooter
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Calendar, Search, Check, X, Clock, AlertCircle } from 'lucide-react';

export function StaffAttendance() {
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [viewType, setViewType] = useState<'classes' | 'camps'>('classes');
  const [searchQuery, setSearchQuery] = useState('');
  const [checkInMode, setCheckInMode] = useState(false);
  const { toast } = useToast();
  
  // Fetch classes for the selected date
  const { data: classes, isLoading: classesLoading } = useQuery({
    queryKey: ['staff-classes', selectedDate, viewType],
    queryFn: async () => {
      // For demo, we'll just return some sample data
      // In a real app, we would fetch from Supabase based on the date and type
      const today = new Date();
      const dayOfWeek = today.getDay();
      
      if (viewType === 'classes') {
        const { data, error } = await supabase
          .from('classes')
          .select('*')
          .eq('day_of_week', dayOfWeek);
          
        if (error) throw error;
        return data;
      } else {
        // Mock camps data for now
        return [
          { id: 'camp1', title: 'Summer Camp Week 1', start_time: '09:00:00', end_time: '15:00:00', color: 'bg-orange-500', room: 'Main Hall' },
          { id: 'camp2', title: 'Gymnastics Intensive', start_time: '10:00:00', end_time: '14:00:00', color: 'bg-orange-500', room: 'Gym A' },
        ];
      }
    }
  });
  
  // UI helpers
  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedDate(e.target.value);
  };
  
  const filteredClasses = classes?.filter(cls => 
    cls.title.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  if (classesLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </div>
    );
  }
  
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-muted-foreground" />
            <Input
              type="date"
              value={selectedDate}
              onChange={handleDateChange}
              className="w-auto"
            />
          </div>
          
          <Tabs value={viewType} onValueChange={(v) => setViewType(v as 'classes' | 'camps')}>
            <TabsList>
              <TabsTrigger value="classes">Classes</TabsTrigger>
              <TabsTrigger value="camps">Camps</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2">
            <Checkbox 
              id="check-in-mode" 
              checked={checkInMode} 
              onCheckedChange={(checked) => setCheckInMode(checked === true)}
            />
            <label htmlFor="check-in-mode" className="text-sm">Check-in Mode</label>
          </div>
          
          <Input
            placeholder="Search classes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-64"
            startIcon={<Search className="h-4 w-4" />}
          />
        </div>
      </div>
      
      <div className="grid grid-cols-1 gap-6">
        {filteredClasses && filteredClasses.length > 0 ? (
          filteredClasses.map(cls => (
            <ClassAttendanceCard
              key={cls.id}
              classData={cls}
              date={selectedDate}
              checkInMode={checkInMode}
            />
          ))
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-10 text-center">
              <Calendar className="h-10 w-10 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No Classes Found</h3>
              <p className="text-sm text-muted-foreground">
                {searchQuery ? "No classes match your search" : "There are no classes scheduled for this date"}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

function ClassAttendanceCard({ classData, date, checkInMode }: {
  classData: any;
  date: string;
  checkInMode: boolean;
}) {
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [attendanceRecords, setAttendanceRecords] = useState<Record<string, string>>({});
  const { toast } = useToast();
  
  useEffect(() => {
    // In a real app, we would fetch the enrolled students for this class
    // For now, let's use demo data
    const fetchStudents = async () => {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from('students')
          .select('*')
          .limit(8);
          
        if (error) throw error;
        
        setStudents(data || []);
        
        // Fetch existing attendance records
        const { data: attendance, error: attendanceError } = await supabase
          .from('attendance')
          .select('*')
          .eq('class_id', classData.id)
          .eq('date', date);
          
        if (attendanceError) throw attendanceError;
        
        const records: Record<string, string> = {};
        (attendance || []).forEach(record => {
          records[record.student_id] = record.status;
        });
        
        setAttendanceRecords(records);
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchStudents();
  }, [classData.id, date]);
  
  const handleAttendanceChange = (studentId: string, status: string) => {
    setAttendanceRecords(prev => ({
      ...prev,
      [studentId]: status
    }));
  };
  
  const saveAttendance = async () => {
    try {
      // In a real app, we would save the attendance records to Supabase
      // For demo, we'll just show a success toast
      toast({
        title: "Attendance saved",
        description: `Attendance for ${classData.title} has been recorded`,
      });
    } catch (error) {
      console.error('Error saving attendance:', error);
      toast({
        title: "Error saving attendance",
        description: "There was a problem recording attendance",
        variant: "destructive",
      });
    }
  };
  
  const startTime = classData.start_time ? 
    format(parse(classData.start_time, 'HH:mm:ss', new Date()), 'h:mm a') : '';
  const endTime = classData.end_time ? 
    format(parse(classData.end_time, 'HH:mm:ss', new Date()), 'h:mm a') : '';
  
  return (
    <Card className={`border-l-4 ${classData.color || 'border-primary'}`}>
      <CardHeader>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div>
            <CardTitle>{classData.title}</CardTitle>
            <CardDescription>
              {startTime} - {endTime} | {classData.room}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline">
              {students.length} Students
            </Badge>
            <Badge variant="outline" className="bg-green-50 text-green-700 hover:bg-green-100">
              <Check className="mr-1 h-3 w-3" /> {Object.keys(attendanceRecords).length} Marked
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {[1, 2, 3, 4].map(i => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        ) : (
          <ScrollArea className="h-80">
            <div className="space-y-2">
              {students.map(student => (
                <div key={student.id} className="flex items-center justify-between p-3 border rounded-md">
                  <div>
                    <div className="font-medium">{student.first_name} {student.last_name}</div>
                    {student.skill_level && (
                      <div className="text-xs text-muted-foreground">
                        Level: {student.skill_level}
                      </div>
                    )}
                  </div>
                  
                  {checkInMode ? (
                    <div className="flex items-center gap-2">
                      <Button
                        variant={attendanceRecords[student.id] === 'present' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => handleAttendanceChange(student.id, 'present')}
                      >
                        <Check className="h-4 w-4 mr-1" />
                        Check In
                      </Button>
                    </div>
                  ) : (
                    <RadioGroup 
                      className="flex space-x-2"
                      value={attendanceRecords[student.id] || ''}
                      onValueChange={(value) => handleAttendanceChange(student.id, value)}
                    >
                      <div className="flex items-center space-x-1">
                        <RadioGroupItem id={`present-${student.id}`} value="present" className="sr-only" />
                        <Label 
                          htmlFor={`present-${student.id}`}
                          className={`cursor-pointer rounded-full p-1 ${
                            attendanceRecords[student.id] === 'present' 
                              ? 'bg-green-100 text-green-600' 
                              : 'bg-muted text-muted-foreground hover:bg-muted/80'
                          }`}
                        >
                          <Check className="h-5 w-5" />
                        </Label>
                      </div>
                      
                      <div className="flex items-center space-x-1">
                        <RadioGroupItem id={`absent-${student.id}`} value="absent" className="sr-only" />
                        <Label 
                          htmlFor={`absent-${student.id}`}
                          className={`cursor-pointer rounded-full p-1 ${
                            attendanceRecords[student.id] === 'absent' 
                              ? 'bg-red-100 text-red-600' 
                              : 'bg-muted text-muted-foreground hover:bg-muted/80'
                          }`}
                        >
                          <X className="h-5 w-5" />
                        </Label>
                      </div>
                      
                      <div className="flex items-center space-x-1">
                        <RadioGroupItem id={`late-${student.id}`} value="late" className="sr-only" />
                        <Label 
                          htmlFor={`late-${student.id}`}
                          className={`cursor-pointer rounded-full p-1 ${
                            attendanceRecords[student.id] === 'late' 
                              ? 'bg-yellow-100 text-yellow-600' 
                              : 'bg-muted text-muted-foreground hover:bg-muted/80'
                          }`}
                        >
                          <Clock className="h-5 w-5" />
                        </Label>
                      </div>
                      
                      <div className="flex items-center space-x-1">
                        <RadioGroupItem id={`excused-${student.id}`} value="excused" className="sr-only" />
                        <Label 
                          htmlFor={`excused-${student.id}`}
                          className={`cursor-pointer rounded-full p-1 ${
                            attendanceRecords[student.id] === 'excused' 
                              ? 'bg-blue-100 text-blue-600' 
                              : 'bg-muted text-muted-foreground hover:bg-muted/80'
                          }`}
                        >
                          <AlertCircle className="h-5 w-5" />
                        </Label>
                      </div>
                    </RadioGroup>
                  )}
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
      <CardFooter className="flex justify-between border-t pt-4">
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
            <div className="w-3 h-3 rounded-full bg-yellow-500 mr-1"></div>
            <span>Late</span>
          </div>
          <div className="flex items-center">
            <div className="w-3 h-3 rounded-full bg-blue-500 mr-1"></div>
            <span>Excused</span>
          </div>
        </div>
        
        <Button onClick={saveAttendance}>
          Save Attendance
        </Button>
      </CardFooter>
    </Card>
  );
}
