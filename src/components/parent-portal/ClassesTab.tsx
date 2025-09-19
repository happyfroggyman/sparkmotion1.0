
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { formatDate, formatTime } from "@/utils/enrollment";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ClassList } from "./ClassList";
import { EventList } from "./EventList";
import { CartSummary } from "./CartSummary";
import { useCart } from "@/contexts/CartContext";

interface ClassInfo {
  id: string;
  name: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  instructor: string;
  schedule: string;
  maxStudents: number;
  minAge: number | null;
  maxAge: number | null;
  ageRange: string;
  price: number;
  gym_id?: string; // Added gym_id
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

// Define an interface for the data returned from the classes table
interface ClassData {
  id: string;
  name: string;
  day_of_week: string | null;
  start_time: string;
  end_time: string;
  instructor: string;
  max_students: number;
  min_age: number | null;
  max_age: number | null;
  price: number | null;
  gym_id: string; // Added gym_id
}

export function ClassesTab() {
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [events, setEvents] = useState<EventInfo[]>([]);
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [activeTab, setActiveTab] = useState("classes");
  const { profile } = useAuth();
  const { toast } = useToast();
  const { addItem } = useCart();

  // Helper function to format age range
  const getAgeRange = (minAge: number | null, maxAge: number | null): string => {
    if (minAge !== null && maxAge !== null) {
      return `${minAge}-${maxAge} years`;
    } else if (minAge !== null) {
      return `${minAge}+ years`;
    } else if (maxAge !== null) {
      return `Up to ${maxAge} years`;
    }
    return 'All ages';
  };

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
      // First get the classes data with gym_id and age ranges
      console.log('Fetching classes with age ranges for gym_id:', profile.gym_id);
      const { data: classData, error: classError } = await supabase
        .from('classes')
        .select('id, name, day_of_week, start_time, end_time, instructor, max_students, min_age, max_age, price, gym_id')
        .eq('gym_id', profile.gym_id);
        
      if (classError) throw classError;
      
      // For each class, get the instructor information
      const formattedClasses = await Promise.all((classData as ClassData[]).map(async (cls) => {
        // Format the class schedule
        const schedule = cls.day_of_week ? 
          `${cls.day_of_week}s, ${formatTime(cls.start_time)} - ${formatTime(cls.end_time)}` : 
          'Schedule not available';
        
        // Default instructor name
        let instructorName = 'Not assigned';
        
        // Only try to fetch instructor if the ID exists and looks like a UUID
        // In this case, instructor is a text field that might contain a UUID string
        if (cls.instructor && cls.instructor.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)) {
          try {
            const { data: instructorData, error: instructorError } = await supabase
              .from('users')
              .select('first_name, last_name')
              .eq('id', cls.instructor)
              .maybeSingle();
              
            if (!instructorError && instructorData) {
              instructorName = `${instructorData.first_name || ''} ${instructorData.last_name || ''}`.trim();
              if (!instructorName) {
                instructorName = 'Not assigned';
              }
            }
          } catch (error) {
            console.error('Error fetching instructor data:', error);
          }
        } else if (cls.instructor) {
          // If instructor is not a UUID, it might already be a name
          instructorName = cls.instructor;
        }
        
        const ageRange = getAgeRange(cls.min_age, cls.max_age);
        console.log(`Class ${cls.name}: min_age=${cls.min_age}, max_age=${cls.max_age}, formatted=${ageRange}`);
        
        return {
          id: cls.id,
          name: cls.name || 'Unnamed Class',
          dayOfWeek: cls.day_of_week || '',
          startTime: cls.start_time,
          endTime: cls.end_time,
          instructor: instructorName,
          schedule,
          maxStudents: cls.max_students || 0,
          minAge: cls.min_age,
          maxAge: cls.max_age,
          ageRange,
          price: cls.price || 0,
          gym_id: cls.gym_id // Include gym_id
        };
      }));
      
      setClasses(formattedClasses);
      console.log('Classes fetched successfully with age ranges:', formattedClasses);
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

  const getEventSchedule = (event: EventInfo) => {
    if (event.isRecurring && event.dayOfWeek) {
      return `Every ${event.dayOfWeek.charAt(0).toUpperCase() + event.dayOfWeek.slice(1)}, ${event.startTime} - ${event.endTime}`;
    } else if (event.date) {
      return `${event.date}, ${event.startTime} - ${event.endTime}`;
    }
    return `${event.startTime} - ${event.endTime}`;
  };

  const handleAddClassToCart = (classId: string) => {
    const classItem = classes.find(c => c.id === classId);
    if (classItem) {
      addItem({
        id: classItem.id,
        type: 'class',
        name: classItem.name,
        price: classItem.price || 0,
        schedule: classItem.schedule,
        gym_id: classItem.gym_id // Include gym_id
      });
      toast({
        title: "Added to Cart",
        description: `${classItem.name} has been added to your cart.`
      });
    }
  };

  const handleAddEventToCart = (eventId: string) => {
    const eventItem = events.find(e => e.id === eventId);
    if (eventItem) {
      addItem({
        id: eventItem.id,
        type: 'event',
        name: eventItem.name,
        price: eventItem.price,
        schedule: getEventSchedule(eventItem)
      });
      toast({
        title: "Added to Cart",
        description: `${eventItem.name} has been added to your cart.`
      });
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Available Classes & Events</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="md:col-span-2">
              <Tabs defaultValue="classes" value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid grid-cols-2 mb-4">
                  <TabsTrigger value="classes">Classes</TabsTrigger>
                  <TabsTrigger value="events">Events</TabsTrigger>
                </TabsList>
                
                <TabsContent value="classes">
                  <ClassList 
                    classes={classes}
                    loading={loadingClasses}
                    onAddToCart={handleAddClassToCart}
                  />
                </TabsContent>
                
                <TabsContent value="events">
                  <EventList 
                    events={events}
                    loading={loadingEvents}
                    onAddToCart={handleAddEventToCart}
                    getEventSchedule={getEventSchedule}
                  />
                </TabsContent>
              </Tabs>
            </div>
            
            <div>
              <CartSummary />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
