
import React, { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from 'date-fns';
import { Class } from '@/types/Class';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from '@/contexts/AuthContext';

interface Event {
  id: string;
  name: string;
  type: string;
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
  event: Event;
}

interface DayClassesDialogProps {
  isOpen: boolean;
  onClose: () => void;
  date: Date | null;
  classes: Class[];
}

interface InstructorMap {
  [key: string]: string;
}

export const DayClassesDialog: React.FC<DayClassesDialogProps> = ({ 
  isOpen, 
  onClose, 
  date, 
  classes 
}) => {
  const navigate = useNavigate();
  const [instructorNames, setInstructorNames] = useState<InstructorMap>({});
  const [loading, setLoading] = useState<boolean>(false);
  const [eventInstances, setEventInstances] = useState<EventInstance[]>([]);
  const [activeTab, setActiveTab] = useState<string>("classes");
  const [eventsLoading, setEventsLoading] = useState<boolean>(false);
  const { profile } = useAuth();
  const [localGymId, setLocalGymId] = useState<string | null>(null);
  const fetchAttempts = useRef<number>(0);
  const maxAttempts = 3;

  // Always initialize variables at the top level
  const formattedDate = date ? format(date, 'yyyy-MM-dd') : '';
  const dayOfWeek = date ? format(date, 'EEEE').toLowerCase() : '';
  const gymId = localGymId || (classes.length > 0 ? classes[0].gym_id : null);
  
  // Fetch gym ID if needed
  useEffect(() => {
    const fetchGymId = async () => {
      if (!isOpen || localGymId || !profile?.gym_id || fetchAttempts.current >= maxAttempts) {
        return;
      }

      try {
        fetchAttempts.current += 1;
        console.log(`Attempting to fetch gymId directly from profile, attempt ${fetchAttempts.current}`);
        if (profile.gym_id) {
          console.log('Found gym_id in profile:', profile.gym_id);
          setLocalGymId(profile.gym_id);
          return;
        }
      } catch (error) {
        console.error('Error getting gymId from profile:', error);
      }
    };

    fetchGymId();
  }, [isOpen, localGymId, profile]);
  
  // Effect to reset events state when dialog opens
  useEffect(() => {
    if (isOpen) {
      console.log('Dialog opened, resetting events state');
      setEventInstances([]);
      fetchAttempts.current = 0;
    }
  }, [isOpen]);

  // Fetch event instances for the selected day
  useEffect(() => {
    console.log('useEffect for events running with:', {
      isOpen,
      date: date ? format(date, 'yyyy-MM-dd') : 'null',
      gymId: gymId ? gymId : 'null',
      formattedDate
    });
    
    const fetchEventInstances = async () => {
      // Only fetch when the dialog is open AND we have date and gymId
      if (!isOpen || !date || !gymId) {
        console.log('Skipping events fetch: conditions not met', {
          isOpen,
          date: date ? 'set' : 'null',
          gymId: gymId ? 'set' : 'null'
        });
        return;
      }
      
      setEventsLoading(true);

      try {
        console.log('Fetching event instances for date:', formattedDate, 'gym ID:', gymId);

        // Fetch event instances for this date
        const { data: instances, error: instancesError } = await supabase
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
              name,
              type,
              is_recurring,
              day_of_week,
              location
            )
          `)
          .eq('date', formattedDate)
          .order('start_time');
          
        if (instancesError) {
          console.error('Error fetching event instances:', instancesError);
          throw instancesError;
        }
        
        console.log('Fetched event instances:', instances);
        
        // Transform the data to include the event details
        const transformedInstances = instances.map(instance => ({
          id: instance.id,
          event_id: instance.event_id,
          date: instance.date,
          start_time: instance.start_time,
          end_time: instance.end_time,
          created_at: instance.created_at,
          event: instance.events
        }));
        
        // Filter instances to only include those from this gym
        const filteredInstances = transformedInstances.filter(instance => {
          // Get the event's gym_id from the joined event data
          return instance.event && instance.event.id; // We'll check the gym_id in a separate query
        });
        
        if (filteredInstances.length > 0) {
          // Fetch the events to check their gym_id
          const eventIds = filteredInstances.map(instance => instance.event_id);
          const { data: eventsData, error: eventsError } = await supabase
            .from('events')
            .select('id, gym_id')
            .in('id', eventIds)
            .eq('gym_id', gymId);
            
          if (eventsError) {
            console.error('Error fetching events for gym_id check:', eventsError);
            throw eventsError;
          }
          
          // Create a map of event IDs that belong to this gym
          const gymEventIds = new Set(eventsData.map(event => event.id));
          
          // Final filter to only include instances whose parent event belongs to this gym
          const gymInstances = filteredInstances.filter(instance => 
            gymEventIds.has(instance.event_id)
          );
          
          console.log('Filtered instances for this gym:', gymInstances);
          setEventInstances(gymInstances);
        } else {
          console.log('No event instances found for this date and gym');
          setEventInstances([]);
        }
      } catch (error) {
        console.error('Error in fetchEventInstances:', error);
        setEventInstances([]);
      } finally {
        setEventsLoading(false);
      }
    };
    
    fetchEventInstances();
  }, [isOpen, date, gymId, formattedDate]);

  // Fetch instructor names
  useEffect(() => {
    console.log('useEffect for instructors running', {
      isOpen,
      classesLength: classes.length
    });
    
    const fetchInstructorNames = async () => {
      if (!isOpen || classes.length === 0) {
        console.log('Skipping instructor fetch: conditions not met');
        return;
      }
      
      setLoading(true);
      
      try {
        // Get unique instructor IDs
        const instructorIds = [...new Set(classes.map(cls => cls.instructor))];
        
        // Filter out IDs that are not UUIDs
        const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        const validInstructorIds = instructorIds.filter(id => uuidPattern.test(id));
        
        if (validInstructorIds.length > 0) {
          const { data, error } = await supabase
            .from('users')
            .select('id, first_name, last_name')
            .in('id', validInstructorIds);
          
          if (error) {
            console.error('Error fetching instructor names:', error);
            return;
          }
          
          console.log('Instructor data fetched:', data);
          const instructorMap: InstructorMap = {};
          data.forEach(user => {
            instructorMap[user.id] = `${user.first_name} ${user.last_name}`;
          });
          
          setInstructorNames(instructorMap);
        }
      } catch (error) {
        console.error('Error in fetchInstructorNames:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchInstructorNames();
  }, [isOpen, classes]);

  // Calculate hasClasses and hasEvents
  const hasClasses = classes.length > 0;
  const hasEvents = eventInstances.length > 0;
  
  // Effect to default to events tab if no classes but there are events
  useEffect(() => {
    if (!hasClasses && hasEvents) {
      setActiveTab("events");
    }
  }, [hasClasses, hasEvents]);

  // Helper functions
  const formatTime = (timeString: string) => {
    try {
      const [hours, minutes] = timeString.split(':');
      return new Date(0, 0, 0, parseInt(hours), parseInt(minutes)).toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      });
    } catch (e) {
      return timeString;
    }
  };

  // Get instructor name or fallback to the raw value
  const getInstructorName = (instructorId: string) => {
    // If it's a UUID and we have a name for it, return the name
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (uuidPattern.test(instructorId) && instructorNames[instructorId]) {
      return instructorNames[instructorId];
    }
    
    // Otherwise return the original value (might be a name already)
    return instructorId;
  };

  // Format event type to be properly capitalized, converting snake_case to Title Case
  const formatEventType = (type: string) => {
    return type
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  // Helper to sort classes by start time
  const sortedClasses = [...classes].sort((a, b) => {
    return a.start_time.localeCompare(b.start_time);
  });

  // Navigate to event details
  const handleEventClick = (eventId: string) => {
    onClose(); // Close the dialog first
    navigate(`/events/${eventId}`);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md md:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Schedule for {date ? format(date, 'MMMM d, yyyy') : ''}</DialogTitle>
        </DialogHeader>
        
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid grid-cols-2">
            <TabsTrigger value="classes">
              Classes {hasClasses && <Badge variant="secondary" className="ml-2">{sortedClasses.length}</Badge>}
            </TabsTrigger>
            <TabsTrigger value="events">
              Events {hasEvents && <Badge variant="secondary" className="ml-2">{eventInstances.length}</Badge>}
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="classes">
            <ScrollArea className="h-[60vh] md:h-[50vh]">
              {loading ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin h-6 w-6 border-4 border-primary border-t-transparent rounded-full"></div>
                </div>
              ) : sortedClasses.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">No classes scheduled for this day.</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Class Name</TableHead>
                      <TableHead>Time</TableHead>
                      <TableHead>Instructor</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedClasses.map((cls) => (
                      <TableRow key={cls.id}>
                        <TableCell className="font-medium">{cls.name}</TableCell>
                        <TableCell>
                          {formatTime(cls.start_time)} - {formatTime(cls.end_time)}
                          {cls.is_recurring && (
                            <Badge variant="outline" className="ml-2">Recurring</Badge>
                          )}
                        </TableCell>
                        <TableCell>{getInstructorName(cls.instructor)}</TableCell>
                        <TableCell>
                          <Button size="sm" variant="outline" asChild>
                            <Link to={`/classes/${cls.id}/students`}>
                              View Students
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </ScrollArea>
          </TabsContent>
          
          <TabsContent value="events">
            <ScrollArea className="h-[60vh] md:h-[50vh]">
              {eventsLoading ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin h-6 w-6 border-4 border-primary border-t-transparent rounded-full"></div>
                </div>
              ) : eventInstances.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">No events scheduled for this day.</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Event Name</TableHead>
                      <TableHead>Time</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Location</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {eventInstances.map((instance) => (
                      <TableRow 
                        key={instance.id}
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() => handleEventClick(instance.event.id)}
                      >
                        <TableCell className="font-medium">{instance.event.name}</TableCell>
                        <TableCell>
                          {formatTime(instance.start_time)} - {formatTime(instance.end_time)}
                          {instance.event.is_recurring && (
                            <Badge variant="outline" className="ml-2">Recurring</Badge>
                          )}
                        </TableCell>
                        <TableCell>{formatEventType(instance.event.type)}</TableCell>
                        <TableCell>{instance.event.location}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </ScrollArea>
          </TabsContent>
        </Tabs>
        
        <DialogFooter>
          <Button onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
