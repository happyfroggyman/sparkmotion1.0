
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate, formatTime } from "@/utils/enrollment";

// Define interfaces for types
interface Enrollment {
  id: string;
  className: string;
  student: string;
  schedule: string;
  startDate: string;
  endDate: string;
  status: string;
}

interface Event {
  id: string;
  name: string;
  date: string;
  time: string;
  location: string;
}

interface AvailableClass {
  id: string;
  name: string;
  schedule: string;
  instructor: string;
  dayOfWeek?: string;
  startTime?: string;
  endTime?: string;
}

export function EnrollmentManager() {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [availableClasses, setAvailableClasses] = useState<AvailableClass[]>([]);
  const [loading, setLoading] = useState(true);
  const { profile } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    const fetchEnrollments = async () => {
      if (!profile?.id) return;

      setLoading(true);
      try {
        // First, get all students associated with this parent
        const { data: studentsData, error: studentError } = await supabase
          .from('students')
          .select('id, first_name, last_name')
          .eq('parent_id', profile.id);
          
        if (studentError) throw studentError;
        
        if (studentsData && studentsData.length > 0) {
          // Now get all enrollments for these students
          const studentIds = studentsData.map(student => student.id);
          
          const { data: enrollmentData, error: enrollmentError } = await supabase
            .from('enrollments')
            .select(`
              id, 
              start_date,
              end_date,
              student_id,
              class_id
            `)
            .in('student_id', studentIds);
            
          if (enrollmentError) throw enrollmentError;
          
          // Fetch class details separately
          const classIds = enrollmentData.map(enrollment => enrollment.class_id);
          
          const { data: classesData, error: classesError } = await supabase
            .from('classes')
            .select(`
              id,
              name,
              day_of_week,
              start_time,
              end_time
            `)
            .in('id', classIds);
            
          if (classesError) throw classesError;
          
          // Create a map of class details for easy lookup
          const classMap = {};
          classesData.forEach(cls => {
            classMap[cls.id] = cls;
          });
          
          // Transform the data into the format we need
          const formattedEnrollments = enrollmentData.map(enrollment => {
            // Find the student for this enrollment
            const student = studentsData.find(s => s.id === enrollment.student_id);
            const studentName = student ? `${student.first_name} ${student.last_name}` : 'Unknown Student';
            
            // Find the class details
            const classDetails = classMap[enrollment.class_id];
            
            // Format the class schedule
            const schedule = classDetails?.day_of_week ? 
              `${classDetails.day_of_week}s, ${formatTime(classDetails.start_time)} - ${formatTime(classDetails.end_time)}` : 
              'Schedule not available';
            
            return {
              id: enrollment.id,
              className: classDetails?.name || 'Unknown Class',
              student: studentName,
              schedule,
              startDate: formatDate(enrollment.start_date),
              endDate: enrollment.end_date ? formatDate(enrollment.end_date) : 'Ongoing',
              status: isEnrollmentActive(enrollment.end_date) ? 'active' : 'inactive'
            };
          });
          
          setEnrollments(formattedEnrollments);
        } else {
          setEnrollments([]);
        }
      } catch (error: any) {
        console.error('Error fetching enrollments:', error.message);
        toast({
          title: "Error",
          description: "Failed to fetch enrollments. Please try again.",
          variant: "destructive"
        });
      }

      // Fetch events
      try {
        const { data: studentsData, error: studentError } = await supabase
          .from('students')
          .select('id, first_name, last_name')
          .eq('parent_id', profile.id);
          
        if (studentError) throw studentError;
        
        if (studentsData && studentsData.length > 0) {
          const studentIds = studentsData.map(student => student.id);
          
          // Fetch event registrations
          const { data: eventData, error: eventError } = await supabase
            .from('event_registrations')
            .select(`
              id,
              event_instance_id,
              student_id
            `)
            .in('student_id', studentIds);
            
          if (eventError) throw eventError;
          
          if (eventData && eventData.length > 0) {
            const eventInstanceIds = eventData.map(reg => reg.event_instance_id);
            
            // Fetch event instances
            const { data: instanceData, error: instanceError } = await supabase
              .from('event_instances')
              .select(`
                id,
                event_id,
                date,
                start_time,
                end_time
              `)
              .in('id', eventInstanceIds);
              
            if (instanceError) throw instanceError;
            
            // Fetch events
            const eventIds = instanceData.map(instance => instance.event_id);
            
            const { data: eventsData, error: eventsError } = await supabase
              .from('events')
              .select(`
                id,
                name,
                location
              `)
              .in('id', eventIds);
              
            if (eventsError) throw eventsError;
            
            // Create maps for easy lookup
            const instanceMap = {};
            instanceData.forEach(instance => {
              instanceMap[instance.id] = instance;
            });
            
            const eventMap = {};
            eventsData.forEach(event => {
              eventMap[event.id] = event;
            });
            
            // Transform the data into the format we need
            const formattedEvents = eventData.map(registration => {
              const instance = instanceMap[registration.event_instance_id];
              const event = instance ? eventMap[instance.event_id] : null;
              
              return {
                id: registration.id,
                name: event?.name || 'Unknown Event',
                date: instance?.date ? formatDate(instance.date) : 'Date not available',
                time: instance ? `${formatTime(instance.start_time)} - ${formatTime(instance.end_time)}` : 'Time not available',
                location: event?.location || 'Location not available'
              };
            });
            
            setEvents(formattedEvents);
          } else {
            setEvents([]);
          }
        } else {
          setEvents([]);
        }
      } catch (error: any) {
        console.error('Error fetching events:', error.message);
        toast({
          title: "Error",
          description: "Failed to fetch events. Please try again.",
          variant: "destructive"
        });
      }

      // Fetch available classes for the parent's gym_id
      try {
        if (!profile?.gym_id) return;
        
        const { data: classesData, error: classesError } = await supabase
          .from('classes')
          .select('id, name, day_of_week, start_time, end_time, instructor')
          .eq('gym_id', profile.gym_id);
          
        if (classesError) throw classesError;
        
        // Transform the data into the format we need
        const formattedClasses = classesData.map(cls => {
          // Format the class schedule
          const schedule = cls.day_of_week ? 
            `${cls.day_of_week}s, ${formatTime(cls.start_time)} - ${formatTime(cls.end_time)}` : 
            'Schedule not available';
          
          return {
            id: cls.id,
            name: cls.name || 'Unnamed Class',
            schedule,
            instructor: cls.instructor || 'Not assigned',
            dayOfWeek: cls.day_of_week,
            startTime: cls.start_time,
            endTime: cls.end_time
          };
        });
        
        setAvailableClasses(formattedClasses);
      } catch (error: any) {
        console.error('Error fetching available classes:', error.message);
        toast({
          title: "Error",
          description: "Failed to fetch available classes. Please try again.",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    };
    
    fetchEnrollments();
  }, [profile?.id, profile?.gym_id, toast]);

  // Helper function to check if enrollment is active
  const isEnrollmentActive = (endDate: string | null) => {
    if (!endDate) return true; // If no end date, consider it active
    const today = new Date();
    const end = new Date(endDate);
    return end >= today;
  };

  if (loading) {
    return (
      <div className="flex justify-center py-6">
        <div className="animate-spin h-6 w-6 border-4 border-primary border-t-transparent rounded-full"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>My Enrollments</CardTitle>
        </CardHeader>
        <CardContent>
          {enrollments.length === 0 ? (
            <p className="text-muted-foreground">No enrollments found.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Class Name</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Schedule</TableHead>
                  <TableHead>Start Date</TableHead>
                  <TableHead>End Date</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {enrollments.map((enrollment) => (
                  <TableRow key={enrollment.id}>
                    <TableCell>{enrollment.className}</TableCell>
                    <TableCell>{enrollment.student}</TableCell>
                    <TableCell>{enrollment.schedule}</TableCell>
                    <TableCell>{enrollment.startDate}</TableCell>
                    <TableCell>{enrollment.endDate}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium 
                        ${enrollment.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                        {enrollment.status.toUpperCase()}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>My Events</CardTitle>
        </CardHeader>
        <CardContent>
          {events.length === 0 ? (
            <p className="text-muted-foreground">No events found.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Event Name</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Location</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {events.map((event) => (
                  <TableRow key={event.id}>
                    <TableCell>{event.name}</TableCell>
                    <TableCell>{event.date}</TableCell>
                    <TableCell>{event.time}</TableCell>
                    <TableCell>{event.location}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      
      {/* Available Classes Section */}
      <Card>
        <CardHeader>
          <CardTitle>Available Classes</CardTitle>
        </CardHeader>
        <CardContent>
          {availableClasses.length === 0 ? (
            <p className="text-muted-foreground">No available classes found.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Class Name</TableHead>
                  <TableHead>Schedule</TableHead>
                  <TableHead>Instructor</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {availableClasses.map((cls) => (
                  <TableRow key={cls.id}>
                    <TableCell>{cls.name}</TableCell>
                    <TableCell>{cls.schedule}</TableCell>
                    <TableCell>{cls.instructor}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
