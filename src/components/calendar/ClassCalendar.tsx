
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Calendar, momentLocalizer, View } from 'react-big-calendar';
import moment from 'moment';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Class } from '@/types/Class';
import { DayClassesDialog } from './DayClassesDialog';
import { withTimeout, getCache, setCache } from '@/utils/queryHelpers';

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
  colorSettings?: { [key: string]: string };
}

export function ClassCalendar({ filterInstructor, onUpdateInstructors, showEvents = true, colorSettings = {} }: ClassCalendarProps) {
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
  const [generatingInstances, setGeneratingInstances] = useState(false);

  // Debug re-renders only when dependencies change  
  useEffect(() => {
    renderCount.current += 1;
    const changed = {
      filterInstructor: prevFilterInstructor.current !== filterInstructor,
      viewDate: prevViewDate.current !== viewDate, 
      view: prevView.current !== view,
      showEvents: prevShowEvents.current !== showEvents
    };
    
    if (Object.values(changed).some(Boolean)) {
      console.log(`ClassCalendar rendered ${renderCount.current} times - Dependencies changed:`, changed);
      
      // Update refs
      prevFilterInstructor.current = filterInstructor;
      prevViewDate.current = viewDate;
      prevView.current = view;
      prevShowEvents.current = showEvents;
    }
  }, [filterInstructor, viewDate, view, showEvents]);

  // Memoize profile.gym_id to prevent re-renders
  const gymId = useMemo(() => profile?.gym_id, [profile?.gym_id]);

  // Ensure event instances are generated when first loading the calendar
  useEffect(() => {
    const generateEventInstances = async () => {
      if (!gymId || generatingInstances) return;
      
      setGeneratingInstances(true);
      try {
        console.log('Generating event instances through edge function');
        
        const { data: response, error } = await supabase.functions.invoke(
          'generate-event-instances',
          {
            method: 'POST',
          }
        );

        if (error) throw new Error(error.message);
        
        console.log('Event generation response:', response);
        if (response.success) {
          console.log(`Successfully generated ${response.generated} event instances`);
        }
      } catch (error: any) {
        console.error('Error generating event instances:', error);
        toast({
          title: "Warning",
          description: "There was an issue generating event instances. Some events may not appear on the calendar.",
          variant: "destructive",
        });
      } finally {
        setGeneratingInstances(false);
      }
    };
    
    generateEventInstances();
  }, [gymId, toast]);

  // Fetch classes from Supabase
  useEffect(() => {
    const fetchClasses = async () => {
      if (!gymId) return;

      // Check cache first
      const cached = getCache(`classes_${gymId}`);
      if (cached) {
        const mappedClasses = cached as Class[];
        setClasses(mappedClasses);
        if (onUpdateInstructors) {
          const instructors = [...new Set(mappedClasses.map(cls => cls.instructor).filter(Boolean))] as string[];
          onUpdateInstructors(instructors);
        }
        return;
      }

      try {
        const classQuery = supabase
          .from('classes')
          .select('id, name, is_recurring, day_of_week, date, start_time, end_time, instructor, class_type_id, gym_id')
          .eq('gym_id', gymId);

        // Race the query against a 20-second timeout
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error('Classes query timeout')), 20000);
        });

        const queryPromise = classQuery.then(result => result as any);
        const { data, error } = await Promise.race([queryPromise, timeoutPromise]);

        if (error) {
          throw error;
        }

        if (data) {
          console.log(`Fetched ${data.length} classes for calendar`);
          
          // Map the database fields to match our required Class type
          const mappedClasses: Class[] = data.map(cls => ({
            ...cls,
            is_recurring: cls.is_recurring ?? false,
            day_of_week: cls.day_of_week || '',
          }));
          
          setClasses(mappedClasses);
          setCache(`classes_${gymId}`, mappedClasses);
          
          // Extract unique instructors for filtering
          if (onUpdateInstructors) {
            const instructors = [...new Set(mappedClasses.map(cls => cls.instructor).filter(Boolean))] as string[];
            onUpdateInstructors(instructors);
          }
        }
      } catch (error: any) {
        console.error('Error fetching classes:', error);
        // Try cached fallback
        const fallback = getCache(`classes_${gymId}`);
        if (fallback) {
          const mappedClasses = fallback as Class[];
          setClasses(mappedClasses);
          if (onUpdateInstructors) {
            const instructors = [...new Set(mappedClasses.map(cls => cls.instructor).filter(Boolean))] as string[];
            onUpdateInstructors(instructors);
          }
        } else {
          toast({
            title: 'Error',
            description: `Failed to load classes: ${error.message}`,
            variant: 'destructive',
          });
        }
      }
    };

    fetchClasses();
  }, [gymId, onUpdateInstructors, toast]);

  // Fetch events from Supabase with robust timeout handling
  useEffect(() => {
    const fetchEvents = async () => {
      if (!gymId || !showEvents) {
        console.log('Skipping events fetch:', showEvents ? 'gymId not available' : 'showEvents is false');
        setEvents([]);
        setEventInstances([]);
        return;
      }

      try {
        // Check cache first
        const cacheKey = `events_${gymId}`;
        const cached = getCache(cacheKey);
        if (cached) {
          setEvents(cached.events || []);
          setEventInstances(cached.instances || []);
          console.log(`Using cached events: ${cached.events?.length || 0}, instances: ${cached.instances?.length || 0}`);
          return;
        }

        // Get current date and date 6 months from now
        const now = moment().startOf('day');
        const sixMonthsLater = moment().add(6, 'months').endOf('day');
        const startDateStr = now.format('YYYY-MM-DD');
        const endDateStr = sixMonthsLater.format('YYYY-MM-DD');
        
        console.log(`Fetching events and instances from ${startDateStr} to ${endDateStr}`);

        // Fetch both recurring events (via instances) and non-recurring events directly
        const [instancesResult, eventsResult] = await Promise.race([
          Promise.all([
            // Fetch event instances with joined event data (for recurring events)
            supabase
              .from('event_instances')
              .select(`
                id,
                event_id,
                date,
                start_time,
                end_time,
                created_at,
                events:event_id (
                  id,
                  gym_id,
                  name,
                  type,
                  date,
                  start_time,
                  end_time,
                  is_recurring,
                  day_of_week
                )
              `)
              .gte('date', startDateStr)
              .lte('date', endDateStr)
              .eq('events.gym_id', gymId),
            
            // Fetch non-recurring events directly
            supabase
              .from('events')
              .select(`
                id,
                gym_id,
                name,
                type,
                date,
                start_time,
                end_time,
                description,
                max_participants,
                location,
                created_at,
                is_recurring,
                day_of_week
              `)
              .eq('gym_id', gymId)
              .eq('is_recurring', false)
              .gte('date', startDateStr)
              .lte('date', endDateStr)
          ]),
          new Promise((_, reject) => {
            setTimeout(() => reject(new Error('Events query timeout')), 20000);
          })
        ]);

        const { data: joinedData, error: instancesError } = instancesResult;
        const { data: directEvents, error: eventsError } = eventsResult;

        if (instancesError && instancesError.code === '42P01') {
          console.error('event_instances table does not exist yet');
          toast({
            title: "Database Setup",
            description: "The event_instances table is being set up. Please try again later.",
            variant: "destructive",
          });
          setEventInstances([]);  
          setEvents([]);
          return;
        }

        if (instancesError || eventsError) {
          throw instancesError || eventsError;
        }
        
        console.log(`Fetched ${joinedData?.length || 0} event instances, ${directEvents?.length || 0} direct events`);
        
        // Process event instances (recurring events)
        const eventsMap = new Map();
        const instancesWithEventDetails = (joinedData || []).map(instance => {
          if (instance.events) {
            eventsMap.set(instance.events.id, instance.events);
          }
          return {
            ...instance,
            event: instance.events
          };
        });
        
        // Add non-recurring events to the map
        (directEvents || []).forEach(event => {
          eventsMap.set(event.id, event);
        });
        
        const uniqueEvents = Array.from(eventsMap.values());
        
        setEvents(uniqueEvents);
        setEventInstances(instancesWithEventDetails);
        
        // Cache the results
        setCache(cacheKey, {
          events: uniqueEvents,
          instances: instancesWithEventDetails
        });
        
      } catch (error: any) {
        console.error('Error fetching events or instances:', error);
        
        // Try cached fallback
        const cacheKey = `events_${gymId}`;
        const fallback = getCache(cacheKey);
        if (fallback) {
          setEvents(fallback.events || []);
          setEventInstances(fallback.instances || []);
          console.log(`Using fallback cached data: ${fallback.events?.length || 0} events, ${fallback.instances?.length || 0} instances`);
        } else {
          toast({
            title: 'Error',
            description: `Failed to load events: ${error.message}`,
            variant: 'destructive',
          });
          setEvents([]);
          setEventInstances([]);
        }
      }
    };

    fetchEvents();
  }, [gymId, toast, showEvents]);

  // Format event type from snake_case to Title Case
  const formatEventType = (type: string): string => {
    if (!type) return '';
    
    // Split the string by underscores and capitalize each word
    return type
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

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

    // Add events from both instances (recurring) and direct events (non-recurring) if showEvents is true
    if (showEvents) {
      // Add recurring events from instances
      if (eventInstances.length > 0) {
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
            
            // Format the event type for display
            const formattedType = formatEventType(instance.event.type);
            
            newEvents.push({
              id: `event-instance-${instance.id}`,
              title: `${instance.event.name} (${formattedType})`,
              start: eventStart,
              end: eventEnd,
              allDay: false,
              resource: instance,
              eventType: 'event'
            });
          }
        });
      }

      // Add non-recurring events directly from events array
      if (events.length > 0) {
        events.forEach(event => {
          // Skip recurring events (they're handled via instances above)
          if (event.is_recurring) return;
          
          // Only process events with a specific date
          if (!event.date) return;
          
          const eventDate = moment(event.date);
          
          // Determine view range based on current view and date
          const viewStartDate = view === 'month' ? 'month' : (view === 'week' ? 'week' : 'day');
          const viewStart = moment(viewDate).startOf(viewStartDate).startOf('week');
          const viewEnd = moment(viewDate).endOf(viewStartDate).endOf('week');
          
          // Only include if it falls within the view range
          if (eventDate.isBetween(viewStart, viewEnd, null, '[]')) {
            const [startHours, startMinutes] = event.start_time.split(':').map(Number);
            const [endHours, endMinutes] = event.end_time.split(':').map(Number);
            
            const eventStart = eventDate.clone().set({ hour: startHours, minute: startMinutes }).toDate();
            const eventEnd = eventDate.clone().set({ hour: endHours, minute: endMinutes }).toDate();
            
            // Format the event type for display
            const formattedType = formatEventType(event.type);
            
            newEvents.push({
              id: `event-${event.id}`,
              title: `${event.name} (${formattedType})`,
              start: eventStart,
              end: eventEnd,
              allDay: false,
              resource: event,
              eventType: 'event'
            });
          }
        });
      }
    }
    
    console.log('Generated calendar events:', newEvents.length);
    return newEvents;
  }, [classes, eventInstances, viewDate, view, filterInstructor, showEvents]);

  // Memoize the handleDayClick function
  const handleDayClick = useCallback((date: Date) => {
    // Format the clicked date to YYYY-MM-DD for comparison
    const clickedDate = moment(date).format('YYYY-MM-DD');
    
    // Filter classes for the selected day - IMPORTANT FIX HERE
    const classesForDay: Class[] = [];
    
    classes.forEach(cls => {
      // Check recurring classes
      if (cls.is_recurring && cls.day_of_week) {
        const dayOfWeek = moment(date).format('dddd').toLowerCase();
        if (cls.day_of_week.toLowerCase() === dayOfWeek) {
          classesForDay.push(cls);
        }
      } 
      // Check non-recurring classes
      else if (cls.date === clickedDate) {
        classesForDay.push(cls);
      }
    });
    
    console.log(`Found ${classesForDay.length} classes for ${clickedDate}`);
    
    setSelectedDate(date);
    setDayClasses(classesForDay);
    setIsDayDialogOpen(true);
  }, [classes]);

  // Custom event component with styling
  const EventComponent = ({ event }: { event: ClassEvent }) => {
    let backgroundColor = '#3b82f6'; // Default blue
    
    if (event.eventType === 'event') {
      // Use color for events (stored with null type_id)
      backgroundColor = colorSettings['events'] || '#f59e0b'; // Default amber for events
    } else if (event.eventType === 'class' && event.resource) {
      // Use color for class based on class_type_id
      const classResource = event.resource as Class;
      backgroundColor = colorSettings[classResource.class_type_id] || '#3b82f6'; // Default blue for classes
    }
    
    return (
      <div 
        className="p-1 text-xs overflow-hidden text-ellipsis whitespace-nowrap text-white rounded"
        style={{ backgroundColor }}
      >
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
      {generatingInstances && (
        <div className="mb-4 p-2 bg-yellow-50 border border-yellow-300 rounded">
          <p className="text-yellow-800 text-sm flex items-center">
            <span className="mr-2 inline-block h-4 w-4 border-2 border-yellow-600 border-t-transparent rounded-full animate-spin"></span>
            Generating event instances...
          </p>
        </div>
      )}
      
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
