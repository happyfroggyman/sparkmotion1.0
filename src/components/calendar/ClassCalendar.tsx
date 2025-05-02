
import React, { useState, useEffect } from 'react';
import { Calendar, momentLocalizer, View } from 'react-big-calendar';
import moment from 'moment';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Class } from '@/types/Class';
import { DayClassesDialog } from './DayClassesDialog';

const localizer = momentLocalizer(moment);

interface ClassEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  allDay: boolean;
  resource: Class;
}

interface ClassCalendarProps {
  filterInstructor?: string;
  onUpdateInstructors?: (instructors: string[]) => void;
}

export function ClassCalendar({ filterInstructor, onUpdateInstructors }: ClassCalendarProps) {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [classes, setClasses] = useState<Class[]>([]);
  const [events, setEvents] = useState<ClassEvent[]>([]);
  const [viewDate, setViewDate] = useState<Date>(new Date());
  const [view, setView] = useState<View>('month');
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [dayClasses, setDayClasses] = useState<Class[]>([]);
  const [isDayDialogOpen, setIsDayDialogOpen] = useState(false);

  // Fetch classes from Supabase (only once on component mount)
  useEffect(() => {
    const fetchClasses = async () => {
      if (!profile?.gym_id) return;

      try {
        const { data, error } = await supabase
          .from('classes')
          .select('*')
          .eq('gym_id', profile.gym_id);

        if (error) {
          throw error;
        }

        if (data) {
          setClasses(data as Class[]);
          
          // Extract unique instructors for filtering
          if (onUpdateInstructors) {
            const instructors = [...new Set(data.map(cls => cls.instructor))];
            onUpdateInstructors(instructors);
          }
        }
      } catch (error: any) {
        toast({
          title: 'Error',
          description: `Failed to load classes: ${error.message}`,
          variant: 'destructive',
        });
      }
    };

    fetchClasses();
  }, [profile, onUpdateInstructors]);

  // Generate events based on current view date whenever classes or view date changes
  useEffect(() => {
    if (!classes.length) return;

    const generateEvents = () => {
      const filteredClasses = filterInstructor 
        ? classes.filter(cls => cls.instructor === filterInstructor)
        : classes;
        
      // Determine view range based on current view and date
      // Fix: Use string literals for startOf and endOf methods
      const viewStartDate = view === 'month' ? 'month' : (view === 'week' ? 'week' : 'day');
      const viewStart = moment(viewDate).startOf(viewStartDate).startOf('week');
      const viewEnd = moment(viewDate).endOf(viewStartDate).endOf('week');
      
      const newEvents: ClassEvent[] = [];

      filteredClasses.forEach(cls => {
        if (cls.is_recurring && cls.day_of_week) {
          // For recurring classes, generate events for each matching day in the view range
          const dayOfWeekIndex = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
            .findIndex(day => day === cls.day_of_week);
            
          if (dayOfWeekIndex !== -1) {
            // Start from view start and find the first occurrence of this day of week
            let currentDate = viewStart.clone();
            if (currentDate.day() !== dayOfWeekIndex) {
              currentDate = currentDate.day(dayOfWeekIndex);
              if (currentDate.isBefore(viewStart)) {
                currentDate.add(1, 'week');
              }
            }
            
            // Generate events for all occurrences in the view range
            while (currentDate.isSameOrBefore(viewEnd)) {
              const [startHours, startMinutes] = cls.start_time.split(':').map(Number);
              const [endHours, endMinutes] = cls.end_time.split(':').map(Number);
              
              const eventStart = currentDate.clone().set({ hour: startHours, minute: startMinutes }).toDate();
              const eventEnd = currentDate.clone().set({ hour: endHours, minute: endMinutes }).toDate();
              
              newEvents.push({
                id: `${cls.id}-${currentDate.format('YYYY-MM-DD')}`,
                title: cls.name,
                start: eventStart,
                end: eventEnd,
                allDay: false,
                resource: cls,
              });
              
              // Move to next week
              currentDate.add(1, 'week');
            }
          }
        } else {
          // For non-recurring classes
          const classDate = moment(cls.date);
          
          // Only include if it falls within the view range
          if (classDate.isBetween(viewStart, viewEnd, null, '[]')) {
            const [startHours, startMinutes] = cls.start_time.split(':').map(Number);
            const [endHours, endMinutes] = cls.end_time.split(':').map(Number);
            
            const eventStart = classDate.clone().set({ hour: startHours, minute: startMinutes }).toDate();
            const eventEnd = classDate.clone().set({ hour: endHours, minute: endMinutes }).toDate();
            
            newEvents.push({
              id: cls.id,
              title: cls.name,
              start: eventStart,
              end: eventEnd,
              allDay: false,
              resource: cls,
            });
          }
        }
      });
      
      setEvents(newEvents);
    };

    generateEvents();
  }, [classes, viewDate, view, filterInstructor]);

  // Handle day click
  const handleDayClick = (date: Date) => {
    // Format the clicked date to YYYY-MM-DD for comparison
    const clickedDate = moment(date).format('YYYY-MM-DD');
    
    // Filter classes for the selected day
    const classesForDay: Class[] = [];
    
    classes.forEach(cls => {
      // Check recurring classes
      if (cls.is_recurring && cls.day_of_week) {
        const dayOfWeek = moment(date).format('dddd');
        if (cls.day_of_week === dayOfWeek) {
          classesForDay.push(cls);
        }
      } 
      // Check non-recurring classes
      else if (cls.date === clickedDate) {
        classesForDay.push(cls);
      }
    });
    
    setSelectedDate(date);
    setDayClasses(classesForDay);
    setIsDayDialogOpen(true);
  };

  // Custom event component with styling
  const EventComponent = ({ event }: { event: ClassEvent }) => (
    <div className="p-1 text-xs overflow-hidden text-ellipsis whitespace-nowrap">
      {event.title}
    </div>
  );

  return (
    <div className="h-full">
      <Calendar
        localizer={localizer}
        events={events}
        startAccessor="start"
        endAccessor="end"
        style={{ height: '100%' }}
        components={{
          event: EventComponent,
        }}
        date={viewDate}
        onNavigate={(newDate) => setViewDate(newDate)}
        onView={(newView) => setView(newView)}
        defaultView="month"
        views={['month', 'week', 'day']}
        onSelectSlot={({ start }) => handleDayClick(start)}
        selectable={true}
        onSelectEvent={(event) => {
          // Also allow clicking directly on an event to show day dialog
          handleDayClick(event.start);
        }}
      />
      
      <DayClassesDialog 
        isOpen={isDayDialogOpen}
        onClose={() => setIsDayDialogOpen(false)}
        date={selectedDate}
        classes={dayClasses}
      />
    </div>
  );
}
