
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate, formatTime } from "@/utils/enrollment";
import { PlusCircle, Calendar } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface ClassInfo {
  id: string;
  name: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  instructor: string;
  schedule: string;
  maxStudents: number;
}

interface EventInfo {
  id: string;
  name: string;
  type: string;
  date: string | null;
  startTime: string;
  endTime: string;
  location: string;
  price: number;
  isRecurring: boolean;
  dayOfWeek: string | null;
}

export function ClassesTab() {
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [events, setEvents] = useState<EventInfo[]>([]);
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>([]);
  const [selectedEventIds, setSelectedEventIds] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState("classes");
  const { profile } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (profile?.gym_id) {
      fetchClasses();
      fetchEvents();
    }
  }, [profile?.gym_id]);

  const fetchClasses = async () => {
    if (!profile?.gym_id) return;

    setLoadingClasses(true);
    try {
      const { data, error } = await supabase
        .from('classes')
        .select('id, name, day_of_week, start_time, end_time, instructor, max_students')
        .eq('gym_id', profile.gym_id);
        
      if (error) throw error;
      
      // Transform the data into the format we need
      const formattedClasses = data.map(cls => {
        // Format the class schedule
        const schedule = cls.day_of_week ? 
          `${cls.day_of_week}s, ${formatTime(cls.start_time)} - ${formatTime(cls.end_time)}` : 
          'Schedule not available';
        
        return {
          id: cls.id,
          name: cls.name || 'Unnamed Class',
          dayOfWeek: cls.day_of_week,
          startTime: cls.start_time,
          endTime: cls.end_time,
          instructor: cls.instructor || 'Not assigned',
          schedule,
          maxStudents: cls.max_students || 0
        };
      });
      
      setClasses(formattedClasses);
    } catch (error: any) {
      console.error('Error fetching classes:', error.message);
      toast({
        title: "Error",
        description: "Failed to fetch classes. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoadingClasses(false);
    }
  };

  const fetchEvents = async () => {
    if (!profile?.gym_id) return;

    setLoadingEvents(true);
    try {
      const { data, error } = await supabase
        .from('events')
        .select('id, name, type, date, start_time, end_time, location, price, is_recurring, day_of_week')
        .eq('gym_id', profile.gym_id);
        
      if (error) throw error;
      
      // Transform the data into the format we need
      const formattedEvents = data.map(event => {
        return {
          id: event.id,
          name: event.name || 'Unnamed Event',
          type: event.type || 'General Event',
          date: event.date ? formatDate(event.date) : null,
          startTime: formatTime(event.start_time),
          endTime: formatTime(event.end_time),
          location: event.location || 'Main Gym',
          // Fix: Convert numeric string to number if needed, then format to string
          price: typeof event.price === 'number' ? event.price : parseFloat(event.price) || 0,
          isRecurring: event.is_recurring,
          dayOfWeek: event.day_of_week
        };
      });
      
      setEvents(formattedEvents);
    } catch (error: any) {
      console.error('Error fetching events:', error.message);
      toast({
        title: "Error",
        description: "Failed to fetch events. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoadingEvents(false);
    }
  };

  const toggleClassSelection = (classId: string) => {
    setSelectedClassIds(prev => {
      if (prev.includes(classId)) {
        return prev.filter(id => id !== classId);
      } else {
        return [...prev, classId];
      }
    });
  };

  const toggleEventSelection = (eventId: string) => {
    setSelectedEventIds(prev => {
      if (prev.includes(eventId)) {
        return prev.filter(id => id !== eventId);
      } else {
        return [...prev, eventId];
      }
    });
  };

  const handleEnrollment = () => {
    const selectedItems = [
      ...selectedClassIds.map(id => {
        const classInfo = classes.find(c => c.id === id);
        return {
          id,
          type: 'class',
          name: classInfo?.name || 'Unknown Class',
          price: 0 // Price would be set based on your business logic
        };
      }),
      ...selectedEventIds.map(id => {
        const eventInfo = events.find(e => e.id === id);
        return {
          id,
          type: 'event',
          name: eventInfo?.name || 'Unknown Event',
          price: eventInfo?.price || 0
        };
      })
    ];

    if (selectedItems.length === 0) {
      toast({
        title: "No Items Selected",
        description: "Please select at least one class or event to enroll in.",
        variant: "destructive"
      });
      return;
    }

    // Navigate to checkout with selected items
    navigate('/checkout', { 
      state: { 
        cartItems: selectedItems
      } 
    });
  };

  const getEventSchedule = (event: EventInfo) => {
    if (event.isRecurring && event.dayOfWeek) {
      return `Every ${event.dayOfWeek.charAt(0).toUpperCase() + event.dayOfWeek.slice(1)}, ${event.startTime} - ${event.endTime}`;
    } else if (event.date) {
      return `${event.date}, ${event.startTime} - ${event.endTime}`;
    }
    return `${event.startTime} - ${event.endTime}`;
  };

  const renderLoading = () => (
    <div className="flex justify-center py-6">
      <div className="animate-spin h-6 w-6 border-4 border-primary border-t-transparent rounded-full"></div>
    </div>
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Available Classes & Events</CardTitle>
          <Button 
            onClick={handleEnrollment} 
            disabled={selectedClassIds.length === 0 && selectedEventIds.length === 0}
            className="flex items-center gap-2"
          >
            <PlusCircle className="h-4 w-4" />
            Enroll in Selected Items
          </Button>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="classes" value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid grid-cols-2 mb-4">
              <TabsTrigger value="classes">Classes</TabsTrigger>
              <TabsTrigger value="events">Events</TabsTrigger>
            </TabsList>
            
            <TabsContent value="classes">
              {loadingClasses ? (
                renderLoading()
              ) : classes.length === 0 ? (
                <p className="text-muted-foreground">No classes available for enrollment.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12"></TableHead>
                      <TableHead>Class Name</TableHead>
                      <TableHead>Schedule</TableHead>
                      <TableHead>Instructor</TableHead>
                      <TableHead>Capacity</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {classes.map((cls) => (
                      <TableRow key={cls.id} className="cursor-pointer hover:bg-muted/50">
                        <TableCell>
                          <input
                            type="checkbox"
                            className="rounded border-gray-300"
                            checked={selectedClassIds.includes(cls.id)}
                            onChange={() => toggleClassSelection(cls.id)}
                            onClick={(e) => e.stopPropagation()}
                          />
                        </TableCell>
                        <TableCell onClick={() => toggleClassSelection(cls.id)}>
                          {cls.name}
                        </TableCell>
                        <TableCell onClick={() => toggleClassSelection(cls.id)}>
                          {cls.schedule}
                        </TableCell>
                        <TableCell onClick={() => toggleClassSelection(cls.id)}>
                          {cls.instructor}
                        </TableCell>
                        <TableCell onClick={() => toggleClassSelection(cls.id)}>
                          {cls.maxStudents} students
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </TabsContent>
            
            <TabsContent value="events">
              {loadingEvents ? (
                renderLoading()
              ) : events.length === 0 ? (
                <p className="text-muted-foreground">No events available for registration.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12"></TableHead>
                      <TableHead>Event Name</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Schedule</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Price</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {events.map((event) => (
                      <TableRow key={event.id} className="cursor-pointer hover:bg-muted/50">
                        <TableCell>
                          <input
                            type="checkbox"
                            className="rounded border-gray-300"
                            checked={selectedEventIds.includes(event.id)}
                            onChange={() => toggleEventSelection(event.id)}
                            onClick={(e) => e.stopPropagation()}
                          />
                        </TableCell>
                        <TableCell onClick={() => toggleEventSelection(event.id)}>
                          {event.name}
                        </TableCell>
                        <TableCell onClick={() => toggleEventSelection(event.id)}>
                          {event.type}
                        </TableCell>
                        <TableCell onClick={() => toggleEventSelection(event.id)}>
                          {getEventSchedule(event)}
                        </TableCell>
                        <TableCell onClick={() => toggleEventSelection(event.id)}>
                          {event.location}
                        </TableCell>
                        <TableCell onClick={() => toggleEventSelection(event.id)}>
                          ${event.price.toFixed(2)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
