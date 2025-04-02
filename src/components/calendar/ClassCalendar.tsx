
import { useState, useEffect, forwardRef, useImperativeHandle } from 'react';
import { 
  addDays, format, startOfWeek, isSameDay, addWeeks, subWeeks, 
  startOfMonth, endOfMonth, addMonths, subMonths, eachDayOfInterval, 
  parse, startOfDay, endOfDay, parseISO
} from 'date-fns';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

// Define the Class interface to match our database schema
interface Class {
  id: string;
  name: string;
  date: string;
  start_time: string;
  end_time: string;
  instructor: string;
  max_students: number;
  gym_id: string;
  created_at: string;
}

interface ClassItemProps {
  classData: Class;
}

const CLASS_COLORS = [
  'bg-gym-blue',
  'bg-gym-purple',
  'bg-gym-coral',
  'bg-green-500',
  'bg-amber-500',
  'bg-rose-500',
];

function ClassItem({ classData }: ClassItemProps) {
  // Derive a consistent color based on the class name
  const colorIndex = classData.name.length % CLASS_COLORS.length;
  const color = CLASS_COLORS[colorIndex];

  // Format the time for display
  const formatTime = (timeStr: string) => {
    try {
      const [hours, minutes] = timeStr.split(':');
      const date = new Date();
      date.setHours(parseInt(hours));
      date.setMinutes(parseInt(minutes));
      return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    } catch (e) {
      return timeStr;
    }
  };

  const startTime = formatTime(classData.start_time);
  const endTime = formatTime(classData.end_time);
  
  return (
    <div className={`rounded-md p-2 mb-2 text-white ${color}`}>
      <div className="font-medium">{classData.name}</div>
      <div className="text-xs opacity-90">{startTime} - {endTime}</div>
      <div className="text-xs mt-1">{classData.instructor}</div>
      <div className="text-xs mt-1">{classData.max_students} students</div>
    </div>
  );
}

interface TimeSlotClassItemProps {
  classData: Class;
  heightPerHour: number;
}

function TimeSlotClassItem({ classData, heightPerHour }: TimeSlotClassItemProps) {
  const colorIndex = classData.name.length % CLASS_COLORS.length;
  const color = CLASS_COLORS[colorIndex];
  
  // Calculate position and height
  const calculatePosition = () => {
    try {
      const [startHour, startMinute] = classData.start_time.split(':').map(Number);
      const [endHour, endMinute] = classData.end_time.split(':').map(Number);
      
      // Calculate how far from the top (9AM is our start)
      const startTimeInMinutes = (startHour - 9) * 60 + startMinute;
      const endTimeInMinutes = (endHour - 9) * 60 + endMinute;
      
      // Calculate the top position and height
      const topPosition = (startTimeInMinutes / 60) * heightPerHour;
      const height = ((endTimeInMinutes - startTimeInMinutes) / 60) * heightPerHour;
      
      return { top: topPosition, height };
    } catch (e) {
      console.error("Error calculating position:", e);
      return { top: 0, height: heightPerHour };
    }
  };

  const { top, height } = calculatePosition();
  
  return (
    <div
      className={`absolute left-0 right-0 mx-1 rounded-md p-2 overflow-hidden ${color} text-white`}
      style={{ top: `${top}px`, height: `${height}px` }}
    >
      <div className="font-medium text-xs whitespace-nowrap overflow-hidden text-ellipsis">
        {classData.name}
      </div>
      {height > 40 && (
        <>
          <div className="text-xs opacity-90 whitespace-nowrap overflow-hidden text-ellipsis">
            {classData.instructor}
          </div>
          {height > 60 && (
            <div className="text-xs whitespace-nowrap overflow-hidden text-ellipsis">
              {classData.max_students} students
            </div>
          )}
        </>
      )}
    </div>
  );
}

interface ClassCalendarProps {
  filterInstructor?: string;
  onUpdateInstructors?: (instructors: string[]) => void;
}

export const ClassCalendar = forwardRef<
  { setAddClassDialogOpen: (open: boolean) => void; setFilterDialogOpen: (open: boolean) => void },
  ClassCalendarProps
>(({ filterInstructor = '', onUpdateInstructors }, ref) => {
  const [view, setView] = useState<'day' | 'week' | 'month'>('week');
  const [currentDate, setCurrentDate] = useState(new Date());
  
  const { profile } = useAuth();
  
  // Expose methods to parent component
  useImperativeHandle(ref, () => ({
    setAddClassDialogOpen: () => {}, // This will be implemented by the parent
    setFilterDialogOpen: () => {}    // This will be implemented by the parent
  }));
  
  // Define date range based on the view
  const getDateRange = () => {
    if (view === 'day') {
      return {
        start: startOfDay(currentDate),
        end: endOfDay(currentDate),
      };
    } else if (view === 'week') {
      const start = startOfWeek(currentDate, { weekStartsOn: 1 });
      return {
        start,
        end: addDays(start, 6),
      };
    } else {
      const start = startOfMonth(currentDate);
      return {
        start,
        end: endOfMonth(currentDate),
      };
    }
  };

  const dateRange = getDateRange();
  
  // Generate days based on current view
  const days = view === 'month'
    ? eachDayOfInterval({ start: dateRange.start, end: dateRange.end })
    : view === 'week'
    ? Array.from({ length: 7 }, (_, i) => addDays(dateRange.start, i))
    : [currentDate];

  // Time slots for day and week views (9AM to 6PM)
  const timeSlots = Array.from({ length: 10 }, (_, i) => {
    const hour = 9 + i;
    const period = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour > 12 ? hour - 12 : hour;
    return `${displayHour}:00 ${period}`;
  });
  
  // Height per hour for time slots
  const heightPerHour = 80;
  
  // Fetch classes from Supabase
  const { data: classes, isLoading } = useQuery({
    queryKey: ['classes', profile?.gym_id, view, currentDate.toISOString(), filterInstructor],
    queryFn: async () => {
      if (!profile?.gym_id) {
        throw new Error('Gym ID not found');
      }
      
      let query = supabase
        .from('classes')
        .select('*')
        .eq('gym_id', profile.gym_id)
        .gte('date', format(dateRange.start, 'yyyy-MM-dd'))
        .lte('date', format(dateRange.end, 'yyyy-MM-dd'));
      
      if (filterInstructor) {
        query = query.eq('instructor', filterInstructor);
      }
      
      const { data, error } = await query;
      
      if (error) {
        console.error('Error fetching classes:', error);
        throw error;
      }
      
      return data as Class[];
    },
    enabled: !!profile?.gym_id,
  });
  
  // Update list of instructors when classes change
  useEffect(() => {
    if (classes && onUpdateInstructors) {
      const uniqueInstructors = Array.from(
        new Set(classes.map(cls => cls.instructor))
      );
      onUpdateInstructors(uniqueInstructors);
    }
  }, [classes, onUpdateInstructors]);
  
  // Get classes for a specific day
  const getClassesForDay = (day: Date) => {
    if (!classes) return [];
    
    return classes.filter(cls => {
      try {
        return isSameDay(parseISO(cls.date), day);
      } catch (e) {
        console.error("Error parsing date:", e);
        return false;
      }
    });
  };

  // Navigation functions
  const goToPrevious = () => {
    if (view === 'day') {
      setCurrentDate(addDays(currentDate, -1));
    } else if (view === 'week') {
      setCurrentDate(subWeeks(currentDate, 1));
    } else {
      setCurrentDate(subMonths(currentDate, 1));
    }
  };

  const goToNext = () => {
    if (view === 'day') {
      setCurrentDate(addDays(currentDate, 1));
    } else if (view === 'week') {
      setCurrentDate(addWeeks(currentDate, 1));
    } else {
      setCurrentDate(addMonths(currentDate, 1));
    }
  };
  
  const goToToday = () => {
    setCurrentDate(new Date());
  };
  
  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="flex flex-row items-center border-b pb-4">
        <div className="flex-1">
          <CardTitle className="text-xl">Class Schedule</CardTitle>
          <p className="text-sm text-muted-foreground">
            {view === 'day'
              ? format(currentDate, 'MMMM d, yyyy')
              : view === 'week'
              ? `${format(dateRange.start, 'MMM d')} - ${format(dateRange.end, 'MMM d, yyyy')}`
              : format(currentDate, 'MMMM yyyy')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={goToToday}>
            Today
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={goToPrevious}
            aria-label="Previous"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={goToNext}
            aria-label="Next"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          
          <Tabs value={view} onValueChange={(value) => setView(value as 'day' | 'week' | 'month')}>
            <TabsList>
              <TabsTrigger value="day">Day</TabsTrigger>
              <TabsTrigger value="week">Week</TabsTrigger>
              <TabsTrigger value="month">Month</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </CardHeader>
      
      <CardContent className="flex-grow overflow-auto p-0">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <CalendarIcon className="h-10 w-10 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">Loading classes...</p>
            </div>
          </div>
        ) : (
          <>
            {view === 'month' ? (
              <div className="grid grid-cols-7 gap-px bg-muted p-1">
                {/* Weekday headers */}
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
                  <div key={day} className="text-center py-2 font-medium text-sm">
                    {day}
                  </div>
                ))}
                
                {/* Calendar grid */}
                {days.map((day) => (
                  <div
                    key={day.toString()}
                    className={cn(
                      "min-h-[120px] bg-card p-1 relative",
                      isSameDay(day, new Date()) && "bg-primary/5",
                      !isSameMonth(day, currentDate) && "opacity-50"
                    )}
                  >
                    <div className={cn(
                      "text-center h-6 w-6 rounded-full mx-auto mb-1 flex items-center justify-center text-sm",
                      isSameDay(day, new Date()) && "bg-primary text-primary-foreground"
                    )}>
                      {format(day, 'd')}
                    </div>
                    <div className="max-h-[200px] overflow-y-auto">
                      {getClassesForDay(day).map((cls) => (
                        <ClassItem key={cls.id} classData={cls} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col h-full">
                {/* Day header for day view */}
                {view === 'day' && (
                  <div className="px-4 py-2 border-b">
                    <h3 className="font-semibold">
                      {format(currentDate, 'EEEE, MMMM d, yyyy')}
                    </h3>
                  </div>
                )}
                
                {/* Week/Day view */}
                <div className="flex flex-1 overflow-auto">
                  {/* Time labels column */}
                  <div className="flex-shrink-0 w-16 border-r">
                    <div className="sticky top-0 h-12 border-b bg-background z-10"></div>
                    {timeSlots.map((time) => (
                      <div 
                        key={time} 
                        className="h-[80px] border-b flex items-start justify-end pr-2 text-xs text-muted-foreground"
                        style={{ height: `${heightPerHour}px` }}
                      >
                        {time}
                      </div>
                    ))}
                  </div>
                  
                  {/* Days columns */}
                  <div className={`flex-grow grid ${view === 'day' ? 'grid-cols-1' : 'grid-cols-7'}`}>
                    {/* Day headers */}
                    {days.map((day) => (
                      <div key={day.toString()} className="flex flex-col">
                        <div className={cn(
                          "sticky top-0 h-12 border-b bg-background z-10 flex items-center justify-center",
                          isSameDay(day, new Date()) && "bg-primary/5"
                        )}>
                          {view === 'week' && (
                            <div className="text-center">
                              <div className="text-sm font-medium">{format(day, 'EEE')}</div>
                              <div className={cn(
                                "text-sm",
                                isSameDay(day, new Date()) && "bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center mx-auto"
                              )}>
                                {format(day, 'd')}
                              </div>
                            </div>
                          )}
                        </div>
                        
                        {/* Time slots with classes */}
                        <div className="relative" style={{ height: `${heightPerHour * timeSlots.length}px` }}>
                          {/* Time slot grid lines */}
                          {timeSlots.map((_, i) => (
                            <div 
                              key={i} 
                              className="border-b absolute w-full" 
                              style={{ top: `${i * heightPerHour}px`, height: `${heightPerHour}px` }}
                            ></div>
                          ))}
                          
                          {/* Classes positioned by time */}
                          {getClassesForDay(day).map((cls) => (
                            <TimeSlotClassItem 
                              key={cls.id} 
                              classData={cls} 
                              heightPerHour={heightPerHour}
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
        
        {/* No classes message */}
        {!isLoading && classes?.length === 0 && (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <CalendarIcon className="h-10 w-10 text-muted-foreground mx-auto mb-4" />
              <p>No classes scheduled</p>
              <p className="text-sm text-muted-foreground mt-1">
                Click "Add Class" to schedule a new class
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
});

// Helper function to check if a date is in the same month
function isSameMonth(date1: Date, date2: Date) {
  return date1.getMonth() === date2.getMonth() && date1.getFullYear() === date2.getFullYear();
}
