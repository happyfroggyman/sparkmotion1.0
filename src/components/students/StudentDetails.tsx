import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Pencil } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { getInitials, getFullName, formatEventType, formatTimeTo12Hour, formatDateWithDayOfWeek } from '@/lib/utils';
import { StudentEditForm } from './StudentEditForm';

// Define types for Student
interface Student {
  id: string;
  first_name: string;
  last_name: string;
  gym_id: string;
  parent_id?: string;
  date_of_birth?: string;
  address?: string;
  email?: string;
  phone?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  medical_notes?: string;
  notes?: string;
  image_url?: string;
  avatar_url?: string;
  created_at?: string;
  updated_at?: string;
  city?: string;
  state?: string;
  zip?: string;
  gender?: string;
  medical_info?: string;
  parent_name?: string;
  relationship?: string;
  skill_level?: string;
}

interface Instructor {
  id: string;
  first_name: string;
  last_name: string;
}

interface ClassEnrollment {
  id: string;
  class: {
    id: string;
    name: string;
    start_time: string;
    end_time: string;
    date: string;
    day_of_week?: string;
    instructor: string;
    instructor_details?: Instructor;
  };
}

interface EventRegistration {
  id: string;
  attended: boolean | null;
  registration_date: string;
  notes: string | null;
  event: {
    id: string;
    name: string;
    date: string;
    start_time: string;
    end_time: string;
    location: string;
    type: string;
  };
}

const StudentDetails: React.FC = () => {
  const { studentId } = useParams<{ studentId: string }>();
  const [student, setStudent] = useState<Student | null>(null);
  const [classes, setClasses] = useState<ClassEnrollment[] | null>(null);
  const [events, setEvents] = useState<EventRegistration[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();
  
  useEffect(() => {
    if (studentId) {
      fetchStudentDetails(studentId);
      fetchStudentClasses(studentId);
      fetchStudentEvents(studentId);
    }
  }, [studentId]);

  const fetchStudentDetails = async (studentId: string) => {
    setIsLoading(true);
    try {
      const response = await supabase.from('students').select('*').eq('id', studentId).single();
      if (response.error) throw response.error;
      
      // Cast the data to Student type to ensure compatibility
      const studentData = response.data as Student;
      setStudent(studentData);
      console.log("Student data:", studentData);
    } catch (error) {
      console.error("Error fetching student details:", error);
      toast({
        title: "Error",
        description: "Failed to load student details.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchStudentClasses = async (studentId: string) => {
    try {
      const response = await supabase
        .from('enrollments')
        .select('id, class_id')
        .eq('student_id', studentId);
          
      if (response.error) throw response.error;
      
      const enrollmentData = response.data;
      console.log("Enrollment data:", enrollmentData);
      
      if (!enrollmentData || enrollmentData.length === 0) {
        setClasses([]);
        return;
      }
      
      // Get all class IDs to fetch class details
      const classIds = enrollmentData.map(enrollment => enrollment.class_id);
      
      // Fetch classes data
      const classesResponse = await supabase
        .from('classes')
        .select('*')
        .in('id', classIds);
          
      if (classesResponse.error) throw classesResponse.error;
      
      const classesData = classesResponse.data;
      console.log("Classes data:", classesData);
      
      // Get unique instructor IDs
      const instructorIds = [...new Set(classesData
        .map(cls => cls.instructor)
        .filter(id => id && id.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)))];
      
      // Fetch instructor details if there are valid UUIDs
      let instructorsData: any[] = [];
      if (instructorIds.length > 0) {
        const { data: instructors, error: instructorsError } = await supabase
          .from('users')
          .select('id, first_name, last_name')
          .in('id', instructorIds);
          
        if (instructorsError) throw instructorsError;
        
        instructorsData = instructors || [];
        console.log("Instructors data:", instructorsData);
      }
      
      // Map enrollment data to ClassEnrollment format
      const formattedClasses: ClassEnrollment[] = enrollmentData.map(enrollment => {
        const classData = classesData.find(c => c.id === enrollment.class_id);
        if (!classData) return null;
        
        // Find instructor details if applicable
        const instructorDetails = instructorsData.find(i => i.id === classData.instructor);
        
        return {
          id: enrollment.id,
          class: {
            id: classData.id,
            name: classData.name,
            start_time: classData.start_time,
            end_time: classData.end_time,
            date: classData.date,
            instructor: classData.instructor,
            instructor_details: instructorDetails || undefined
          }
        };
      }).filter(Boolean) as ClassEnrollment[];
      
      setClasses(formattedClasses);
    } catch (error) {
      console.error("Error fetching student classes:", error);
      toast({
        title: "Error",
        description: "Failed to load student's classes.",
        variant: "destructive",
      });
    }
  };

  const fetchStudentEvents = async (studentId: string) => {
    try {
      // Get event registrations for the student
      const { data: registrations, error: registrationsError } = await supabase
        .from('event_registrations')
        .select('id, registration_date, attended, notes, event_instance_id')
        .eq('student_id', studentId);
        
      if (registrationsError) throw registrationsError;
      
      if (!registrations || registrations.length === 0) {
        setEvents([]);
        return;
      }
      
      console.log("Event registrations:", registrations);
      
      // Get all event instance IDs
      const instanceIds = registrations.map(reg => reg.event_instance_id);
      
      // Fetch event instances with their associated event data
      const { data: instances, error: instancesError } = await supabase
        .from('event_instances')
        .select('id, date, start_time, end_time, event_id, events(id, name, location, type)')
        .in('id', instanceIds);
        
      if (instancesError) throw instancesError;
      console.log("Event instances:", instances);
      
      // Map the data to our EventRegistration format
      const formattedEvents: EventRegistration[] = registrations.map(registration => {
        const instance = instances.find(inst => inst.id === registration.event_instance_id);
        if (!instance) return null;
        
        return {
          id: registration.id,
          attended: registration.attended,
          registration_date: registration.registration_date,
          notes: registration.notes,
          event: {
            id: instance.events.id,
            name: instance.events.name,
            date: instance.date,
            start_time: instance.start_time,
            end_time: instance.end_time,
            location: instance.events.location,
            type: instance.events.type
          }
        };
      }).filter(Boolean) as EventRegistration[];
      
      setEvents(formattedEvents);
      console.log("Formatted events:", formattedEvents);
    } catch (error) {
      console.error("Error fetching student events:", error);
      toast({
        title: "Error",
        description: "Failed to load student's events.",
        variant: "destructive",
      });
      setEvents([]);
    }
  };

  // Calculate age from date of birth
  const calculateAge = (dateOfBirth?: string): string => {
    if (!dateOfBirth) return 'N/A';
    
    const dob = new Date(dateOfBirth);
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
      age--;
    }
    
    return `${age} years`;
  };

  // Format date for display
  const formatDate = (dateString?: string): string => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toISOString().substring(0, 10);
  };

  // Helper function to get instructor name
  const getInstructorName = (enrollment: ClassEnrollment): string => {
    if (enrollment.class.instructor_details) {
      return `${enrollment.class.instructor_details.first_name} ${enrollment.class.instructor_details.last_name}`;
    }
    
    // If we don't have instructor details, display the raw value
    return enrollment.class.instructor || 'Unknown';
  };

  // Handle click on class row to navigate to class details
  const handleClassClick = (classId: string) => {
    navigate(`/classes/${classId}/students`);
  };

  // Handle click on event row to navigate to event details
  const handleEventClick = (eventId: string) => {
    navigate(`/events/${eventId}`);
  };

  // Handle edit button click
  const handleEditClick = () => {
    setIsEditDialogOpen(true);
  };

  // Handle successful edit
  const handleEditSuccess = () => {
    setIsEditDialogOpen(false);
    if (studentId) {
      fetchStudentDetails(studentId); // Refresh student data
    }
  };

  // Handle edit cancel
  const handleEditCancel = () => {
    setIsEditDialogOpen(false);
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-bold">Student Details</h1>
          </div>
          <div className="text-center py-12">Loading student details...</div>
        </div>
      </DashboardLayout>
    );
  }

  if (!student) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-bold">Student Details</h1>
            <Button variant="outline" onClick={() => navigate('/students')}>Back</Button>
          </div>
          <Card>
            <CardContent className="pt-6">
              <p className="text-center">Student not found.</p>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">Student Details</h1>
          <Button variant="outline" onClick={() => navigate('/students')}>Back</Button>
        </div>
        
        {/* Personal Information Card */}
        <Card className="mb-6">
          <CardHeader className="flex flex-row justify-between items-start">
            <div>
              <CardTitle>Personal Information</CardTitle>
              <CardDescription>Basic details about the student</CardDescription>
            </div>
            <Button size="sm" variant="ghost" onClick={handleEditClick}>
              <Pencil className="h-4 w-4 mr-1" />
              Edit
            </Button>
          </CardHeader>
          <CardContent>
            <div className="flex items-start mb-6">
              <Avatar className="h-20 w-20 mr-6">
                <AvatarImage src={student.avatar_url || student.image_url} />
                <AvatarFallback>{getInitials(student.first_name, student.last_name)}</AvatarFallback>
              </Avatar>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-12 flex-1">
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">Full Name</p>
                  <p className="text-base">{getFullName(student.first_name, student.last_name)}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">Gender</p>
                  <p className="text-base">{student.gender || 'Not specified'}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">Date of Birth</p>
                  <p className="text-base">{formatDate(student.date_of_birth)}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">Age</p>
                  <p className="text-base">{calculateAge(student.date_of_birth)}</p>
                </div>
                {student.skill_level && (
                  <div className="col-span-2">
                    <Badge variant="secondary">{student.skill_level}</Badge>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
        
        {/* Contact Information Card */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Contact Information</CardTitle>
            <CardDescription>Contact details for the student</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-12">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Email</p>
                <p className="text-base">{student.email || 'Not provided'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Phone</p>
                <p className="text-base">{student.phone || 'Not provided'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Parent/Guardian</p>
                <p className="text-base">{student.parent_name || 'Not provided'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Relationship</p>
                <p className="text-base">{student.relationship || 'Not provided'}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        {/* Address Card */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Address</CardTitle>
            <CardDescription>Student's address information</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-12">
              <div className="col-span-2">
                <p className="text-sm font-medium text-muted-foreground mb-1">Street Address</p>
                <p className="text-base">{student.address || 'Not provided'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">City</p>
                <p className="text-base">{student.city || 'Not provided'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">State</p>
                <p className="text-base">{student.state || 'Not provided'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">ZIP Code</p>
                <p className="text-base">{student.zip || 'Not provided'}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        {/* Class Enrollments Card */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Class Enrollments</CardTitle>
            <CardDescription>Classes the student is registered for</CardDescription>
          </CardHeader>
          <CardContent>
            {classes && classes.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Class Name</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>Instructor</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {classes.map((enrollment) => (
                    <TableRow 
                      key={enrollment.id}
                      onClick={() => handleClassClick(enrollment.class.id)}
                      className="cursor-pointer hover:bg-muted/50"
                    >
                      <TableCell>{enrollment.class.name}</TableCell>
                      <TableCell>
                        {formatDateWithDayOfWeek(
                          enrollment.class.date, 
                          false, // Don't use UTC for classes
                          enrollment.class.day_of_week // Use the explicit day_of_week if available
                        )}
                      </TableCell>
                      <TableCell>{`${formatTimeTo12Hour(enrollment.class.start_time)} - ${formatTimeTo12Hour(enrollment.class.end_time)}`}</TableCell>
                      <TableCell>{getInstructorName(enrollment)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p>No classes enrolled.</p>
            )}
          </CardContent>
        </Card>

        {/* Event Registrations Card */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Event Registrations</CardTitle>
            <CardDescription>Events the student is registered for</CardDescription>
          </CardHeader>
          <CardContent>
            {events && events.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Event Name</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {events.map((registration) => (
                    <TableRow 
                      key={registration.id}
                      onClick={() => handleEventClick(registration.event.id)}
                      className="cursor-pointer hover:bg-muted/50"
                    >
                      <TableCell>{registration.event.name}</TableCell>
                      <TableCell>{formatDateWithDayOfWeek(registration.event.date, true)}</TableCell>
                      <TableCell>{`${formatTimeTo12Hour(registration.event.start_time)} - ${formatTimeTo12Hour(registration.event.end_time)}`}</TableCell>
                      <TableCell>{registration.event.location}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{formatEventType(registration.event.type)}</Badge>
                      </TableCell>
                      <TableCell>
                        {registration.attended === true ? (
                          <Badge variant="default" className="bg-green-100 text-green-800">Attended</Badge>
                        ) : registration.attended === false ? (
                          <Badge variant="destructive" className="bg-red-100 text-red-800">Missed</Badge>
                        ) : (
                          <Badge variant="outline" className="bg-gray-100">Upcoming</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p>No events registered.</p>
            )}
          </CardContent>
        </Card>
        
        {/* Medical Information Card */}
        <Card>
          <CardHeader>
            <CardTitle>Medical Information</CardTitle>
            <CardDescription>Important health-related notes</CardDescription>
          </CardHeader>
          <CardContent>
            <p>{student.medical_notes || student.medical_info || 'No medical information provided.'}</p>
          </CardContent>
        </Card>

        {/* Edit Student Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Student Information</DialogTitle>
              <DialogDescription>
                Update {student.first_name} {student.last_name}'s information
              </DialogDescription>
            </DialogHeader>
            <StudentEditForm 
              student={student} 
              onSuccess={handleEditSuccess} 
              onCancel={handleEditCancel} 
            />
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default StudentDetails;
