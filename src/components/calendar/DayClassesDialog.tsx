
import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Calendar, Clock, MapPin, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';

interface Class {
  id: string;
  name: string;
  start_time: string;
  end_time: string;
  instructor: string;
  instructor_name?: string; // Added to store the instructor name
  date: string;
  max_students: number;
  is_recurring: boolean;
  day_of_week: string | null;
}

interface Event {
  id: string;
  name: string;
  type: string;
  is_recurring: boolean;
  day_of_week: string | null;
  location: string;
  description?: string;
  max_participants: number;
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

interface Instructor {
  id: string;
  first_name: string;
  last_name: string;
}

interface DayClassesDialogProps {
  isOpen: boolean;
  onClose: () => void;
  date: Date | null;
  classes: Class[];
}

export function DayClassesDialog({ isOpen, onClose, date, classes }: DayClassesDialogProps) {
  const { profile } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [eventInstances, setEventInstances] = useState<EventInstance[]>([]);
  const [loading, setLoading] = useState(false);
  const [classesWithInstructors, setClassesWithInstructors] = useState<Class[]>([]);

  // Reset state when date changes or dialog opens/closes
  useEffect(() => {
    if (!isOpen) {
      setEventInstances([]);
      setClassesWithInstructors([]);
      return;
    }
    
    if (isOpen && date && profile?.gym_id) {
      // Reset states when a new date is selected
      setClassesWithInstructors([]);
      setEventInstances([]);
      
      fetchEventInstances();
      updateClassesWithInstructorNames();
    }
  }, [isOpen, date, profile?.gym_id, classes]);

  const updateClassesWithInstructorNames = async () => {
    if (!classes.length) return;
    
    try {
      // Get unique instructor IDs
      const instructorIds = [...new Set(classes.map(cls => cls.instructor))];
      
      // Fetch instructors data
      const { data: instructors, error } = await supabase
        .from('users')
        .select('id, first_name, last_name')
        .in('id', instructorIds);
      
      if (error) throw error;
      
      // Create a map of instructor IDs to names
      const instructorMap = (instructors || []).reduce((acc: Record<string, string>, instructor) => {
        acc[instructor.id] = `${instructor.first_name} ${instructor.last_name}`;
        return acc;
      }, {});
      
      // Update classes with instructor names
      const updatedClasses = classes.map(cls => ({
        ...cls,
        instructor_name: instructorMap[cls.instructor] || cls.instructor // Fallback to ID if name not found
      }));
      
      setClassesWithInstructors(updatedClasses);
    } catch (error: any) {
      console.error('Error fetching instructor names:', error);
      // Still use the classes we have, just without instructor names
      setClassesWithInstructors(classes);
    }
  };

  const fetchEventInstances = async () => {
    if (!date || !profile?.gym_id) return;
    
    setLoading(true);
    const formattedDate = date.toISOString().split('T')[0];
    
    try {
      // Fetch event instances for the selected date with event details joined
      const { data, error } = await supabase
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
            location,
            max_participants,
            description
          )
        `)
        .eq('date', formattedDate)
        .filter('events.gym_id', 'eq', profile.gym_id);
      
      if (error) throw error;
      
      // Transform the data to match the EventInstance interface with event properties properly nested
      const transformedData: EventInstance[] = (data || []).map((item: any) => ({
        id: item.id,
        event_id: item.event_id,
        date: item.date,
        start_time: item.start_time,
        end_time: item.end_time,
        created_at: item.created_at,
        event: item.events // This is now a single object, not an array
      }));
      
      setEventInstances(transformedData);
    } catch (error: any) {
      console.error('Error fetching event instances:', error);
      toast({
        title: 'Error',
        description: `Failed to load event instances: ${error.message}`,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  // Format event type from snake_case to Title Case
  const formatEventType = (type: string): string => {
    if (!type) return '';
    
    // Split the string by underscores and capitalize each word
    return type
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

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

  const handleViewEventDetails = (eventId: string) => {
    onClose();
    navigate(`/events/${eventId}`);
  };
  
  const handleViewClassDetails = (classId: string) => {
    onClose();
    navigate(`/classes/${classId}/students`);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{date ? format(date, 'EEEE, MMMM d, yyyy') : 'Classes'}</DialogTitle>
          <DialogDescription>
            Classes and events scheduled for this day
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          {/* Classes Section */}
          {classesWithInstructors.length > 0 && (
            <div>
              <h3 className="text-lg font-medium mb-2">Classes</h3>
              <div className="space-y-3">
                {classesWithInstructors.map((cls) => (
                  <Card 
                    key={cls.id} 
                    className="border-l-4 border-l-blue-500 cursor-pointer hover:shadow-md transition-shadow"
                    onClick={() => handleViewClassDetails(cls.id)}
                  >
                    <CardContent className="p-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-medium">{cls.name}</h4>
                          <div className="flex items-center text-sm text-muted-foreground mt-1">
                            <Clock className="h-3 w-3 mr-1" />
                            {formatTime(cls.start_time)} - {formatTime(cls.end_time)}
                          </div>
                          <div className="flex items-center text-sm text-muted-foreground mt-1">
                            <Users className="h-3 w-3 mr-1" />
                            Instructor: {cls.instructor_name || cls.instructor}
                          </div>
                        </div>
                        <Badge>{cls.is_recurring ? 'Recurring' : 'One-time'}</Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Events Section */}
          {eventInstances.length > 0 && (
            <div>
              <h3 className="text-lg font-medium mb-2">Events</h3>
              <div className="space-y-3">
                {eventInstances.map((instance) => (
                  <Card 
                    key={instance.id} 
                    className="border-l-4 border-l-amber-500 cursor-pointer hover:shadow-md transition-shadow"
                    onClick={() => handleViewEventDetails(instance.event_id)}
                  >
                    <CardContent className="p-3">
                      {instance.event ? (
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-medium">{instance.event.name}</h4>
                            <div className="flex items-center text-sm text-muted-foreground mt-1">
                              <Clock className="h-3 w-3 mr-1" />
                              {formatTime(instance.start_time)} - {formatTime(instance.end_time)}
                            </div>
                            <div className="flex items-center text-sm text-muted-foreground mt-1">
                              <MapPin className="h-3 w-3 mr-1" />
                              {instance.event.location}
                            </div>
                          </div>
                          <Badge variant="outline">{formatEventType(instance.event.type)}</Badge>
                        </div>
                      ) : (
                        <div>Event data not available</div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {classesWithInstructors.length === 0 && eventInstances.length === 0 && !loading && (
            <div className="text-center py-4 text-muted-foreground">
              No classes or events scheduled for this day.
            </div>
          )}

          {loading && (
            <div className="text-center py-4">
              <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-primary/20 border-t-primary"></div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
