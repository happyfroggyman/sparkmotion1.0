
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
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
  resource: Class | Event | EventInstance;
  eventType: 'class' | 'event';
}

interface Event {
  id: string;
  gym_id: string;
  name: string;
  type: string;
  date: string | null;
  start_time: string;
  end_time: string;
  description: string;
  max_participants: number;
  location: string;
  created_at?: string;
  is_recurring: boolean;
  day_of_week?: string | null;
}

interface EventInstance {
  id: string;
  event_id: string;
  date: string;
  start_time: string;
  end_time: string;
  created_at: string;
  event?: Event; // Optional joined event data
}

interface ClassCalendarProps {
  filterInstructor?: string;
  onUpdateInstructors?: (instructors: string[]) => void;
  showEvents?: boolean;
}

export function ClassCalendar({ filterInstructor, onUpdateInstructors, showEvents = true }: ClassCalendarProps) {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [classes, setClasses] = useState<Class[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [eventInstances, setEventInstances] = useState<EventInstance[]>([]);
  const [viewDate, setViewDate] = useState<Date>(new Date());
  const [view, setView] = useState<View>('month');
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [dayClasses, setDayClasses] = useState<Class[]>([]);
  const [isDayDialogOpen, setIsDayDialogOpen] = useState(false);
  const renderCount = useRef(0);
  const prevFilterInstructor = useRef(filterInstructor);
  const prevViewDate = useRef(viewDate);
  const prevView = useRef(view);
  const prevShowEvents = useRef(showEvents);

  // Debug re-renders only when dependencies change
  useEffect(() => {
    renderCount.current += 1;
    console.log(`ClassCalendar rendered ${renderCount.current} times`, { showEvents });
  });

  // Memoize profile.gym_id to prevent re-renders
  const gymId = useMemo(() => profile?.gym_id, [profile?.gym_id]);

  // Fetch classes from Supabase
  useEffect(() => {
    const fetchClasses = async () => {
      if (!gymId) return;

      try {
        const { data, error } = await supabase
          .from('classes')
          .select('*')
          .eq('gym_id', gymId);

        if (error) {
          throw error;
        }

        if (data) {
          console.log(`Fetched ${data.length} classes for calendar`);
          
          // Map the database fields to match our required Class type
          // Ensuring is_recurring is always set (not optional)
          // Ensuring day_of_week is always a string (not null)
          const mappedClasses: Class[] = data.map(cls => ({
            ...cls,
            is_recurring: cls.is_recurring ?? false, // Default to false if null/undefined
            day_of_week: cls.day_of_week || '', // Default to empty string if null/undefined
          }));
          
          setClasses(mappedClasses);
          
          // Extract unique instructors for filtering
          if (onUpdateInstructors) {
            const instructors = [...new Set(mappedClasses.map(cls => cls.instructor))];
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
  }, [gymId, onUpdateInstructors, toast]);

  // Fetch events from Supabase
  useEffect(() => {
    const fetchEvents = async () => {
      if (!gymId || !showEvents) {
        // Skip fetching events if showEvents is false
        console.log('Skipping events fetch:', showEvents ? 'gymId not available' : 'showEvents is false');
        setEvents([]);
        setEventInstances([]);
        return;
      }

      try {
        // Fetch all events (needed for details like name, type, etc.)
        const { data: eventsData, error: eventsError } = await supabase
          .from('events')
          .select('*')
          .eq('gym_id', gymId);

        if (eventsError) {
          throw eventsError;
        }

        setEvents(eventsData as Event[] || []);
        console.log('Fetched events for calendar:', eventsData?.length || 0);

        // Determine date range for the current view
        const viewStartDate = new Date(viewDate);
        const viewEndDate = new Date(viewDate);
        
        if (view === 'month') {
          viewStartDate.setDate(1); // First day of month
          viewEndDate.setMonth(viewEndDate.getMonth() + 1, 0); // Last day of month
        } else if (view === 'week') {
          const day = viewStartDate.getDay();
          viewStartDate.setDate(viewStartDate.getDate() - day); // First day of week (Sunday)
          viewEndDate.setDate(viewEndDate.getDate() + (6 - day)); // Last day of week (Saturday)
        }
        
        // Adjust to include padding days
        viewStartDate.setDate(viewStartDate.getDate() - 7); // One week before
        viewEndDate.setDate(viewEndDate.getDate() + 7); // One week after
        
        // Format dates for Supabase query
        const startDateStr = viewStartDate.toISOString().split('T')[0];
        const endDateStr = viewEndDate.toISOString().split('T')[0];
        
        console.log(`Fetching event instances from ${startDateStr} to ${endDateStr}`);
        
        // Fetch event instances for the date range
        const { data: instancesData, error: instancesError } = await supabase
          .from('event_instances')
          .select(`
            id, 
            event_id, 
            date, 
            start_time, 
            end_time, 
            created_at
          `)
          .gte('date', startDateStr)
          .lte('date', endDateStr);
          
        if (instancesError) {
          throw instancesError;
        }
        
        console.log(`Fetched ${instancesData?.length || 0} event instances`);
        
        // Merge event details with instances
        const instancesWithEventDetails = (instancesData || []).map(instance => {
          const parentEvent = eventsData?.find(event => event.id === instance.event_id);
          return {
            ...instance,
            event: parentEvent
          };
        });
        
        setEventInstances(instancesWithEventDetails);
        
        // Generate any missing instances if needed
        if (instancesData?.length === 0 || instancesData?.some(i => !i.event_id)) {
          console.log('Generating event instances for the view range');
          try {
            // Call the edge function instead of the database function directly
            const { data: generationResponse, error: fetchError } = await supabase.functions.invoke(
              'generate-event-instances'
            );
            
            if (fetchError) throw fetchError;
            
            console.log(`Generated event instances response:`, generationResponse);
            
            // If we generated new instances, fetch them again
            if (generationResponse && generationResponse.generated > 0) {
              const { data: refreshedInstances, error: refreshError } = await supabase
                .from('event_instances')
                .select(`
                  id, 
                  event_id, 
                  date, 
                  start_time, 
                  end_time, 
                  created_at
                `)
                .gte('date', startDateStr)
                .lte('date', endDateStr);
                
              if (refreshError) throw refreshError;
              
              console.log(`Refreshed with ${refreshedInstances?.length} event instances`);
              
              // Merge event details with instances
              const refreshedWithDetails = (refreshedInstances || []).map(instance => {
                const parentEvent = eventsData?.find(event => event.id === instance.event_id);
                return {
                  ...instance,
                  event: parentEvent
                };
              });
              
              setEventInstances(refreshedWithDetails);
            }
          } catch (genError: any) {
            console.error('Error generating event instances:', genError);
          }
        }
      } catch (error: any) {
        toast({
          title: 'Error',
          description: `Failed to load events: ${error.message}`,
          variant: 'destructive',
        });
      }
    };

    fetchEvents();
  }, [gymId, toast, showEvents, viewDate, view]);

  // Generate events using useMemo - only run when dependencies actually change
  const calendarEvents = useMemo(() => {
    // Check if we actually need to regenerate calendar events
    if (
      prevFilterInstructor.current === filterInstructor &&
      prevViewDate.current.getMonth() === viewDate.getMonth() &&
      prevViewDate.current.getFullYear() === viewDate.getFullYear() &&
      prevView.current === view &&
      prevShowEvents.current === showEvents &&
      !classes.length && 
      !eventInstances.length
    ) {
      return [];
    }

    // Update refs for future comparisons
    prevFilterInstructor.current = filterInstructor;
    prevViewDate.current = viewDate;
    prevView.current = view;
    prevShowEvents.current = showEvents;
    
    // Only log when we're actually regenerating
    console.log('Generating calendar events...', { 
      showEvents, 
      classesCount: classes.length, 
      eventInstancesCount: eventInstances.length 
    });

    if (!classes.length && (!eventInstances.length || !showEvents)) return [];
    
    const filteredClasses = filterInstructor 
      ? classes.filter(cls => cls.instructor === filterInstructor)
      : classes;
    
    const newEvents: ClassEvent[] = [];

    // Generate class events
    filteredClasses.forEach(cls => {
      if (cls.is_recurring && cls.day_of_week) {
        // For recurring classes, generate events for each matching day in the view range
        const dayOfWeekIndex = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
          .findIndex(day => day === cls.day_of_week?.toLowerCase());
          
        if (dayOfWeekIndex !== -1) {
          // Determine view range based on current view and date
          const viewStartDate = view === 'month' ? 'month' : (view === 'week' ? 'week' : 'day');
          const viewStart = moment(viewDate).startOf(viewStartDate).startOf('week');
          const viewEnd = moment(viewDate).endOf(viewStartDate).endOf('week');
          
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
              id: `class-${cls.id}-${currentDate.format('YYYY-MM-DD')}`,
              title: cls.name,
              start: eventStart,
              end: eventEnd,
              allDay: false,
              resource: cls,
              eventType: 'class'
            });
            
            // Move to next week
            currentDate.add(1, 'week');
          }
        }
      } else if (cls.date) {
        // For non-recurring classes
        const classDate = moment(cls.date);
        
        // Determine view range based on current view and date
        const viewStartDate = view === 'month' ? 'month' : (view === 'week' ? 'week' : 'day');
        const viewStart = moment(viewDate).startOf(viewStartDate).startOf('week');
        const viewEnd = moment(viewDate).endOf(viewStartDate).endOf('week');
        
        // Only include if it falls within the view range
        if (classDate.isBetween(viewStart, viewEnd, null, '[]')) {
          const [startHours, startMinutes] = cls.start_time.split(':').map(Number);
          const [endHours, endMinutes] = cls.end_time.split(':').map(Number);
          
          const eventStart = classDate.clone().set({ hour: startHours, minute: startMinutes }).toDate();
          const eventEnd = classDate.clone().set({ hour: endHours, minute: endMinutes }).toDate();
          
          newEvents.push({
            id: `class-${cls.id}`,
            title: cls.name,
            start: eventStart,
            end: eventEnd,
            allDay: false,
            resource: cls,
            eventType: 'class'
          });
        }
      }
    });

    // Add events from event instances if showEvents is true
    if (showEvents && eventInstances.length > 0) {
      eventInstances.forEach(instance => {
        if (!instance.event) return; // Skip if no parent event data
        
        const instanceDate = moment(instance.date);
        
        // Determine view range based on current view and date
        const viewStartDate = view === 'month' ? 'month' : (view === 'week' ? 'week' : 'day');
        const viewStart = moment(viewDate).startOf(viewStartDate).startOf('week');
        const viewEnd = moment(viewDate).endOf(viewStartDate).endOf('week');
        
        // Only include if it falls within the view range
        if (instanceDate.isBetween(viewStart, viewEnd, null, '[]')) {
          const [startHours, startMinutes] = instance.start_time.split(':').map(Number);
          const [endHours, endMinutes] = instance.end_time.split(':').map(Number);
          
          const eventStart = instanceDate.clone().set({ hour: startHours, minute: startMinutes }).toDate();
          const eventEnd = instanceDate.clone().set({ hour: endHours, minute: endMinutes }).toDate();
          
          newEvents.push({
            id: `event-instance-${instance.id}`,
            title: `${instance.event.name} (${instance.event.type})`,
            start: eventStart,
            end: eventEnd,
            allDay: false,
            resource: instance,
            eventType: 'event'
          });
        }
      });
    }
    
    console.log('Generated calendar events:', newEvents.length);
    return newEvents;
  }, [classes, eventInstances, viewDate, view, filterInstructor, showEvents]);

  // Memoize the handleDayClick function
  const handleDayClick = useCallback((date: Date) => {
    // Format the clicked date to YYYY-MM-DD for comparison
    const clickedDate = moment(date).format('YYYY-MM-DD');
    
    // Filter classes for the selected day
    const classesForDay: Class[] = [];
    
    classes.forEach(cls => {
      // Check recurring classes
      if (cls.is_recurring && cls.day_of_week) {
        const dayOfWeek = moment(date).format('dddd');
        if (cls.day_of_week.toLowerCase() === dayOfWeek.toLowerCase()) {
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
  }, [classes]);

  // Custom event component with styling
  const EventComponent = ({ event }: { event: ClassEvent }) => {
    const bgColor = event.eventType === 'event' ? 'bg-amber-500' : 'bg-blue-500';
    
    return (
      <div className={`p-1 text-xs overflow-hidden text-ellipsis whitespace-nowrap text-white rounded ${bgColor}`}>
        {event.title}
      </div>
    );
  };

  // Memoize navigation handlers
  const handleNavigate = useCallback((newDate: Date) => {
    setViewDate(newDate);
  }, []);

  const handleViewChange = useCallback((newView: View) => {
    setView(newView);
  }, []);

  // Memoize event selection handler
  const handleSelectEvent = useCallback((event: any) => {
    // Also allow clicking directly on an event to show day dialog
    handleDayClick(event.start);
  }, [handleDayClick]);

  return (
    <div className="h-full">
      <Calendar
        localizer={localizer}
        events={calendarEvents}
        startAccessor="start"
        endAccessor="end"
        style={{ height: '100%' }}
        components={{
          event: EventComponent,
        }}
        date={viewDate}
        onNavigate={handleNavigate}
        onView={handleViewChange}
        defaultView="month"
        views={['month', 'week', 'day']}
        onSelectSlot={({ start }) => handleDayClick(start)}
        selectable={true}
        onSelectEvent={handleSelectEvent}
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
