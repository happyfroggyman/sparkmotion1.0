
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { formatDate, formatTime } from "@/utils/enrollment";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { ClassList } from "./ClassList";
import { EventList } from "./EventList";
import { EnrollmentDialog } from "./EnrollmentDialog";
import { useParams } from "react-router-dom";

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
  description?: string;
  gym_id?: string;
  payment_plans?: any;
  registration_fee?: number;
  registration_fee_required?: boolean;
  registration_fee_description?: string;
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
  description: string | null;
  gym_id: string;
  payment_plans: any;
  registration_fee: number | null;
  registration_fee_required: boolean | null;
  registration_fee_description: string | null;
}

export function ClassesTab() {
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [events, setEvents] = useState<EventInfo[]>([]);
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [activeTab, setActiveTab] = useState("classes");
  const [searchQuery, setSearchQuery] = useState("");
  const { profile } = useAuth();
  const { toast } = useToast();
  const { gymSlug } = useParams<{ gymSlug: string }>();
  const [gymId, setGymId] = useState<string | null>(null);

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

  // Fetch gym ID from slug if not authenticated
  useEffect(() => {
    const fetchGymIdFromSlug = async () => {
      if (!profile?.gym_id && gymSlug) {
        try {
          const { data: gym, error } = await supabase
            .from("gyms")
            .select("id")
            .eq("slug", gymSlug)
            .maybeSingle();

          if (error) {
            console.error("Error fetching gym by slug:", error);
            return;
          }

          if (gym) {
            setGymId(gym.id);
          }
        } catch (err) {
          console.error("Error fetching gym:", err);
        }
      }
    };

    fetchGymIdFromSlug();
  }, [gymSlug, profile]);

  useEffect(() => {
    if (profile?.gym_id || gymId) {
      fetchClasses();
      fetchEvents();
    }
  }, [profile?.gym_id, gymId]);

  const fetchClasses = async () => {
    const currentGymId = profile?.gym_id || gymId;
    
    if (!currentGymId) {
      console.log("No gym_id available, skipping class fetch");
      setLoadingClasses(false);
      return;
    }

    setLoadingClasses(true);
    try {
      // First get the classes data with gym_id and age ranges
      console.log('Fetching classes with age ranges for gym_id:', currentGymId);
      const { data: classData, error: classError } = await supabase
        .from('classes')
        .select('id, name, day_of_week, start_time, end_time, instructor, max_students, min_age, max_age, price, description, gym_id, payment_plans, registration_fee, registration_fee_required, registration_fee_description')
        .eq('gym_id', currentGymId);
        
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
          description: cls.description || undefined,
          gym_id: cls.gym_id,
          payment_plans: cls.payment_plans,
          registration_fee: cls.registration_fee || undefined,
          registration_fee_required: cls.registration_fee_required || false,
          registration_fee_description: cls.registration_fee_description || undefined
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
    const currentGymId = profile?.gym_id || gymId;
    
    if (!currentGymId) {
      console.log("No gym_id available, skipping events fetch");
      setLoadingEvents(false);
      return;
    }

    setLoadingEvents(true);
    try {
      const { data, error } = await supabase
        .from('events')
        .select('id, name, type, date, start_time, end_time, location, price, is_recurring, day_of_week')
        .eq('gym_id', currentGymId);
        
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

  const [selectedClass, setSelectedClass] = useState<ClassInfo | null>(null);
  const [enrollmentDialogOpen, setEnrollmentDialogOpen] = useState(false);

  const handleEnroll = (classId: string) => {
    const classItem = classes.find(c => c.id === classId);
    if (classItem) {
      setSelectedClass(classItem);
      setEnrollmentDialogOpen(true);
    }
  };

  const handleEnrollmentSuccess = () => {
    fetchClasses();
    toast({
      title: "Enrollment Successful",
      description: "Your students have been enrolled in the class"
    });
  };

  const handleAddEventToCart = (eventId: string) => {
    toast({
      title: "Coming Soon",
      description: "Event enrollment will be available soon"
    });
  };

  // Filter classes based on search query
  const filteredClasses = classes.filter(classItem => 
    classItem.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    classItem.instructor.toLowerCase().includes(searchQuery.toLowerCase()) ||
    classItem.dayOfWeek.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Filter events based on search query
  const filteredEvents = events.filter(event => 
    event.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    event.type.toLowerCase().includes(searchQuery.toLowerCase()) ||
    event.location.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Browse Classes & Events</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative mb-6">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, instructor, day, or location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          <Tabs defaultValue="classes" value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid grid-cols-2 mb-6">
              <TabsTrigger value="classes">Classes</TabsTrigger>
              <TabsTrigger value="events">Events</TabsTrigger>
            </TabsList>
            
            <TabsContent value="classes">
              <ClassList 
                classes={filteredClasses}
                loading={loadingClasses}
                onEnroll={handleEnroll}
              />
            </TabsContent>
            
            <TabsContent value="events">
              <EventList 
                events={filteredEvents}
                loading={loadingEvents}
                onAddToCart={handleAddEventToCart}
                getEventSchedule={getEventSchedule}
              />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <EnrollmentDialog
        isOpen={enrollmentDialogOpen}
        onClose={() => setEnrollmentDialogOpen(false)}
        classInfo={selectedClass}
        onSuccess={handleEnrollmentSuccess}
      />
    </div>
  );
}
