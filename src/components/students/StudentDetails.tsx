import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import {
  Card, 
  CardHeader, 
  CardTitle, 
  CardDescription, 
  CardContent,
  CardFooter
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChevronLeft, UserPlus, CalendarPlus, RepeatIcon, Pencil, Save, X, Calendar } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Student } from '@/types/supabase';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { enrollStudentInClass } from '@/utils/enrollment';
import { ProfilePictureUpload } from './ProfilePictureUpload';
import { format, parseISO } from 'date-fns';
import { getInitials, getFullName } from '@/lib/utils';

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
    instructor: string;
    instructorDetails?: Instructor; // Optional property
  };
}

interface ClassOption {
  id: string;
  name: string;
  date: string;
  start_time: string;
  end_time: string;
  is_recurring?: boolean;
  day_of_week?: string;
  instructor?: string;
  nextOccurrenceDate?: string;
}

interface StudentFormData {
  first_name: string;
  last_name: string;
  date_of_birth: string | null;
  gender: string | null;
  skill_level: string | null;
  email: string | null;
  phone: string | null;
  parent_name: string | null;
  relationship: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  medical_info: string | null;
}

interface StudentEvent {
  id: string;
  event_name: string;
  event_date: string;
  event_time: string;
  event_type: string;
  location: string;
  registration_date: string;
  event_instance_id: string;
  event_id: string;
}

const StudentDetails = () => {
  const { studentId } = useParams<{ studentId: string }>();
  const { user, profile } = useAuth();
  const [student, setStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrollments, setEnrollments] = useState<ClassEnrollment[]>([]);
  const [instructors, setInstructors] = useState<Record<string, Instructor>>({});
  const [loadingEnrollments, setLoadingEnrollments] = useState(true);
  const [loadingClasses, setLoadingClasses] = useState(false);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [allClasses, setAllClasses] = useState<ClassOption[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [isEnrollDialogOpen, setIsEnrollDialogOpen] = useState(false);
  const [enrollLoading, setEnrollLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<StudentFormData>({
    first_name: '',
    last_name: '',
    date_of_birth: null,
    gender: null,
    skill_level: null,
    email: null,
    phone: null,
    parent_name: null,
    relationship: null,
    address: null,
    city: null,
    state: null,
    zip: null,
    medical_info: null
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [studentEvents, setStudentEvents] = useState<StudentEvent[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const { toast } = useToast();
  const navigate = useNavigate();
  
  // Determine if we came from a class details page
  const isFromClassDetails = location.pathname.includes('/students') && location.pathname.split('/').length === 3 && 
    document.referrer.includes('/classes/') && document.referrer.includes('/students');
  
  // Extract class ID from referrer if coming from class details
  const getClassIdFromReferrer = () => {
    if (isFromClassDetails && document.referrer) {
      const urlParts = document.referrer.split('/');
      const classIdIndex = urlParts.findIndex(part => part === 'classes') + 1;
      if (classIdIndex > 0 && classIdIndex < urlParts.length) {
        return urlParts[classIdIndex];
      }
    }
    return null;
  };
  
  const classId = getClassIdFromReferrer();

  // Calculate the next occurrence date for a recurring class
  const getNextOccurrenceDate = (classDate: string, dayOfWeek: string | undefined): string => {
    // If no day of week specified, we can't calculate next occurrence
    if (!dayOfWeek) return classDate;
    
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Reset time part for date comparison
    
    const dayMap: Record<string, number> = {
      'Sunday': 0, 'Monday': 1, 'Tuesday': 2, 'Wednesday': 3, 
      'Thursday': 4, 'Friday': 5, 'Saturday': 6
    };
    
    // Get day of week as number (0-6)
    const dayNumber = dayMap[dayOfWeek];
    
    if (dayNumber === undefined) return classDate;
    
    // Calculate the next occurrence
    const nextDate = new Date(today);
    const daysUntilNext = (dayNumber - today.getDay() + 7) % 7;
    nextDate.setDate(today.getDate() + (daysUntilNext === 0 ? 7 : daysUntilNext));
    
    // Format to YYYY-MM-DD
    return nextDate.toISOString().split('T')[0];
  };

  useEffect(() => {
    const fetchStudentDetails = async () => {
      if (!studentId) return;
      try {
        const { data, error } = await supabase
          .from('students')
          .select('*')
          .eq('id', studentId)
          .single();

        if (error) {
          throw error;
        }

        setStudent(data as Student);
        
        // Initialize form data from student
        setFormData({
          first_name: data.first_name || '',
          last_name: data.last_name || '',
          date_of_birth: data.date_of_birth || null,
          gender: data.gender || null,
          skill_level: data.skill_level || null,
          email: data.email || null,
          phone: data.phone || null,
          parent_name: data.parent_name || null,
          relationship: data.relationship || null,
          address: data.address || null,
          city: data.city || null,
          state: data.state || null,
          zip: data.zip || null,
          medical_info: data.medical_info || null
        });
      } catch (error: any) {
        console.error('Error fetching student details:', error.message);
        toast({
          title: "Error",
          description: "Failed to load student details. Please try again.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchStudentDetails();
  }, [studentId, toast]);

  useEffect(() => {
    const fetchInstructors = async () => {
      if (!profile?.gym_id) return;
      
      try {
        const { data, error } = await supabase
          .from('users')
          .select('id, first_name, last_name')
          .eq('gym_id', profile.gym_id)
          .eq('role', 'staff')
          .order('last_name', { ascending: true });
          
        if (error) throw error;
        
        // Create a map of instructor IDs to their details
        const instructorsMap: Record<string, Instructor> = {};
        data?.forEach(instructor => {
          instructorsMap[instructor.id] = instructor;
        });
        
        setInstructors(instructorsMap);
      } catch (error: any) {
        console.error('Error fetching instructors:', error.message);
      }
    };
    
    fetchInstructors();
  }, [profile?.gym_id]);

  useEffect(() => {
    const fetchEnrollments = async () => {
      if (!studentId) return;

      try {
        // Step 1: Fetch enrollments for the student
        const { data: enrollmentsData, error: enrollmentsError } = await supabase
          .from('enrollments')
          .select('id, class_id')
          .eq('student_id', studentId);

        if (enrollmentsError) {
          throw enrollmentsError;
        }

        console.log('Raw enrollments data:', enrollmentsData);

        if (!enrollmentsData || enrollmentsData.length === 0) {
          setEnrollments([]);
          setLoadingEnrollments(false);
          return;
        }

        // Step 2: Fetch class details for the enrollments
        const classIds = enrollmentsData.map(enrollment => enrollment.class_id);
        const { data: classesData, error: classesError } = await supabase
          .from('classes')
          .select('id, name, start_time, end_time, date, instructor')
          .in('id', classIds);

        if (classesError) {
          throw classesError;
        }

        console.log('Raw classes data:', classesData);

        // Step 3: Map enrollments to ClassEnrollment type with corrected type predicate
        const transformedEnrollments = enrollmentsData.map(enrollment => {
          const classData = classesData?.find(cls => cls.id === enrollment.class_id);
          if (!classData) {
            console.warn(`No class data found for enrollment with class_id ${enrollment.class_id}`);
            return null;
          }
          return {
            id: enrollment.id,
            class: {
              id: classData.id,
              name: classData.name,
              start_time: classData.start_time,
              end_time: classData.end_time,
              date: classData.date,
              instructor: classData.instructor,
              instructorDetails: instructors[classData.instructor]
            },
          };
        }).filter((enrollment): enrollment is ClassEnrollment => 
          enrollment !== null && 
          typeof enrollment === 'object' && 
          'id' in enrollment && 
          'class' in enrollment && 
          typeof enrollment.class === 'object' && 
          'id' in enrollment.class && 
          'name' in enrollment.class && 
          'start_time' in enrollment.class && 
          'end_time' in enrollment.class && 
          'date' in enrollment.class && 
          'instructor' in enrollment.class
        );

        console.log('Transformed enrollments:', transformedEnrollments);
        setEnrollments(transformedEnrollments);
      } catch (error: any) {
        console.error('Error fetching enrollments:', error.message);
        toast({
          title: "Error",
          description: "Failed to load class enrollments. Please try again.",
          variant: "destructive",
        });
      } finally {
        setLoadingEnrollments(false);
      }
    };

    // Re-fetch enrollments when instructors change
    if (Object.keys(instructors).length > 0) {
      fetchEnrollments();
    }
  }, [studentId, toast, instructors]);

  // Fetch available classes for the dialog with improved handling of recurring classes
  const fetchAvailableClasses = async () => {
    if (!profile?.gym_id) {
      console.error("Error: No gym_id found in user profile", profile);
      toast({
        title: "Error",
        description: "Could not fetch gym information. Please try again.",
        variant: "destructive",
      });
      return;
    }

    setLoadingClasses(true);
    console.log('Attempting to fetch classes for gym:', profile.gym_id);

    try {
      // Format today's date in YYYY-MM-DD format for comparison
      const today = new Date();
      const todayFormatted = today.toISOString().split('T')[0];

      console.log('Today\'s date for filtering:', todayFormatted);

      // Fetch all classes for this gym, including recurring information
      const { data: allClassesData, error: allClassesError } = await supabase
        .from('classes')
        .select('id, name, date, start_time, end_time, instructor, is_recurring, day_of_week')
        .eq('gym_id', profile.gym_id);
        
      if (allClassesError) {
        console.error("Error fetching classes:", allClassesError);
        throw allClassesError;
      }

      console.log('All classes in this gym:', allClassesData);
      console.log('Total number of classes:', allClassesData?.length || 0);
      console.log('All class dates:', allClassesData?.map(cls => cls.date) || []);
      setAllClasses(allClassesData || []);

      // Process classes to handle recurring ones
      const availableClasses = allClassesData?.map(classItem => {
        const isRecurring = classItem.is_recurring;
        
        // For recurring classes, calculate the next occurrence date
        if (isRecurring) {
          const nextOccurrenceDate = getNextOccurrenceDate(classItem.date, classItem.day_of_week);
          
          return {
            ...classItem,
            nextOccurrenceDate,
            // Keep the original date for reference, but use next occurrence for filtering
            originalDate: classItem.date,
            date: nextOccurrenceDate
          };
        }
        
        return classItem;
      }).filter(cls => {
        // Filter out past dates for both regular and recurring classes
        const classDate = new Date(cls.date);
        classDate.setHours(0, 0, 0, 0); // Reset time part for comparison
        
        const todayDate = new Date(todayFormatted);
        return classDate >= todayDate;
      }) || [];
      
      console.log('Available classes after processing recurring dates:', availableClasses);
      console.log('Number of available classes:', availableClasses.length);
      
      // Sort by date
      availableClasses.sort((a, b) => {
        const dateA = new Date(a.date);
        const dateB = new Date(b.date);
        return dateA.getTime() - dateB.getTime();
      });
      
      setClasses(availableClasses);
    } catch (error: any) {
      console.error('Error fetching available classes:', error.message);
      toast({
        title: "Error",
        description: "Failed to load available classes. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoadingClasses(false);
    }
  };

  // Open enrollment dialog and fetch classes
  const openEnrollmentDialog = () => {
    fetchAvailableClasses();
    setIsEnrollDialogOpen(true);
  };

  // Handle form submission to enroll the student
  const handleEnrollSubmit = async () => {
    if (!selectedClassId) {
      toast({
        title: "Error",
        description: "Please select a class to enroll in.",
        variant: "destructive",
      });
      return;
    }

    if (!studentId) {
      toast({
        title: "Error",
        description: "Student ID not found.",
        variant: "destructive",
      });
      return;
    }

    setEnrollLoading(true);

    try {
      // Use our utility function to handle the enrollment
      const result = await enrollStudentInClass(studentId, selectedClassId, profile?.gym_id);
      
      if (!result.success) {
        throw new Error(result.error || "Failed to enroll student");
      }

      // If enrollment was successful and we have the new enrollment
      if (result.enrollment) {
        setEnrollments(prev => [...prev, result.enrollment!]);
      } else {
        // Otherwise, refresh enrollments from the database
        const { data: enrollmentsData, error: enrollmentsError } = await supabase
          .from('enrollments')
          .select('id, class_id')
          .eq('student_id', studentId);

        if (enrollmentsError) throw enrollmentsError;

        if (enrollmentsData && enrollmentsData.length > 0) {
          const classIds = enrollmentsData.map(enrollment => enrollment.class_id);
          const { data: classesData, error: classesError } = await supabase
            .from('classes')
            .select('id, name, start_time, end_time, date, instructor')
            .in('id', classIds);

          if (classesError) throw classesError;

          const transformedEnrollments = enrollmentsData.map(enrollment => {
            const classData = classesData.find(cls => cls.id === enrollment.class_id);
            if (!classData) return null;
            return {
              id: enrollment.id,
              class: {
                id: classData.id,
                name: classData.name,
                start_time: classData.start_time,
                end_time: classData.end_time,
                date: classData.date,
                instructor: classData.instructor,
              },
            };
          }).filter((enrollment): enrollment is ClassEnrollment => enrollment !== null);

          setEnrollments(transformedEnrollments);
        }
      }
      
      toast({
        title: "Success",
        description: "Student successfully enrolled in class.",
      });

      setIsEnrollDialogOpen(false);
      setSelectedClassId('');
    } catch (error: any) {
      console.error('Error enrolling student:', error.message);
      toast({
        title: "Error",
        description: error.message || "Failed to enroll student.",
        variant: "destructive",
      });
    } finally {
      setEnrollLoading(false);
    }
  };

  // Fetch student event registrations
  useEffect(() => {
    const fetchStudentEvents = async () => {
      if (!studentId) return;
      
      setLoadingEvents(true);
      try {
        // Fetch event registrations that have event instance data
        const { data, error } = await supabase
          .from('event_registrations')
          .select(`
            id,
            registration_date,
            event_instance_id,
            event_instances:event_instance_id (
              id,
              date,
              start_time,
              end_time,
              event_id,
              events:event_id (
                id,
                name,
                type,
                location
              )
            )
          `)
          .eq('student_id', studentId);
          
        if (error) throw error;
        
        console.log('Student event registrations:', data);
        
        if (!data || data.length === 0) {
          setStudentEvents([]);
          return;
        }
        
        // Transform the data to match StudentEvent structure
        const transformedData = data.map(registration => {
          const instance = registration.event_instances;
          const event = instance?.events;
          
          if (!instance || !event) return null;
          
          return {
            id: registration.id,
            event_name: event.name,
            event_date: instance.date,
            event_time: `${instance.start_time} - ${instance.end_time}`,
            event_type: event.type,
            location: event.location,
            registration_date: registration.registration_date,
            event_instance_id: instance.id,
            event_id: event.id
          };
        }).filter(Boolean) as StudentEvent[];
        
        console.log('Transformed student events:', transformedData);
        setStudentEvents(transformedData);
        
      } catch (error: any) {
        console.error('Error fetching student events:', error.message);
        toast({
          title: "Error",
          description: "Failed to load student event registrations",
          variant: "destructive",
        });
        setStudentEvents([]);
      } finally {
        setLoadingEvents(false);
      }
    };
    
    fetchStudentEvents();
  }, [studentId, toast]);

  // Calculate age from date of birth
  const calculateAge = (dateOfBirth?: string) => {
    if (!dateOfBirth) return 'N/A';
    
    const birthDate = new Date(dateOfBirth);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDifference = today.getMonth() - birthDate.getMonth();
    
    if (monthDifference < 0 || (monthDifference === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    
    return age;
  };

  // Format date - UPDATED to handle date strings without timezone shift
  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    
    try {
      // Parse the date without adjusting for timezone
      // Split by T to handle ISO strings if they come in that format
      const datePart = dateString.split('T')[0];
      const [year, month, day] = datePart.split('-').map(Number);
      
      // Create a date using local timezone (avoids timezone shifts)
      const date = new Date(year, month - 1, day);
      
      return date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch (e) {
      console.error('Error formatting date:', e, dateString);
      return dateString;
    }
  };

  // Format time to 12 hour format
  const formatTime = (time?: string): string => {
    if (!time) return 'N/A';
    
    try {
      // Create a date object with today's date and the time
      const date = new Date();
      const [hours, minutes] = time.split(':').map(Number);
      date.setHours(hours, minutes);
      
      return date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
    } catch (e) {
      return time; // Fall back to the original time string if parsing fails
    }
  };

  // Format event type for display
  const formatEventType = (type: string): string => {
    if (!type) return '';
    
    // Split the string by underscores and capitalize each word
    return type
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const handleProfilePictureUpdate = (avatarUrl: string) => {
    if (student) {
      setStudent({
        ...student,
        avatar_url: avatarUrl || null
      });
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId) return;
    
    setIsSubmitting(true);
    
    try {
      const { error } = await supabase
        .from('students')
        .update({
          first_name: formData.first_name,
          last_name: formData.last_name,
          date_of_birth: formData.date_of_birth,
          gender: formData.gender,
          skill_level: formData.skill_level,
          email: formData.email,
          phone: formData.phone,
          parent_name: formData.parent_name,
          relationship: formData.relationship,
          address: formData.address,
          city: formData.city,
          state: formData.state,
          zip: formData.zip,
          medical_info: formData.medical_info
        })
        .eq('id', studentId);
        
      if (error) throw error;
      
      // Update the local student state with the new data
      if (student) {
        setStudent({
          ...student,
          ...formData
        });
      }
      
      toast({
        title: "Success",
        description: "Student information updated successfully",
      });
      
      setIsEditing(false);
    } catch (error: any) {
      console.error('Error updating student:', error.message);
      toast({
        title: "Error",
        description: `Failed to update student information: ${error.message}`,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    // Reset form data to current student data
    if (student) {
      setFormData({
        first_name: student.first_name || '',
        last_name: student.last_name || '',
        date_of_birth: student.date_of_birth || null,
        gender: student.gender || null,
        skill_level: student.skill_level || null,
        email: student.email || null,
        phone: student.phone || null,
        parent_name: student.parent_name || null,
        relationship: student.relationship || null,
        address: student.address || null,
        city: student.city || null,
        state: student.state || null,
        zip: student.zip || null,
        medical_info: student.medical_info || null
      });
    }
    setIsEditing(false);
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Student Details</h1>
          <div className="flex space-x-2">
            {isEditing ? (
              <Button variant="outline" onClick={handleCancel}>
                <X className="h-4 w-4 mr-2" />
                Cancel
              </Button>
            ) : (
              <Button variant="outline" onClick={() => navigate(-1)}>
                <ChevronLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
          </div>
        ) : !student ? (
          <Card>
            <CardHeader>
              <CardTitle>Student Not Found</CardTitle>
              <CardDescription>The student you are looking for does not exist or has been removed.</CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild>
                <Link to="/students">Return to Student Roster</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <div>
                  <CardTitle>Personal Information</CardTitle>
                  <CardDescription>Basic details about the student</CardDescription>
                </div>
                {!isEditing && (
                  <Button variant="outline" onClick={() => setIsEditing(true)}>
                    <Pencil className="h-4 w-4 mr-2" />
                    Edit
                  </Button>
                )}
              </CardHeader>
              <CardContent>
                {isEditing ? (
                  <form onSubmit={handleSubmit}>
                    <div className="space-y-4">
                      {/* Profile Picture Upload */}
                      <div className="flex justify-center mb-6">
                        <ProfilePictureUpload
                          studentId={student.id}
                          currentAvatarUrl={student.avatar_url || null}
                          studentName={`${student.first_name} ${student.last_name}`}
                          onSuccess={handleProfilePictureUpdate}
                        />
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="first_name">First Name*</Label>
                          <Input 
                            id="first_name"
                            name="first_name"
                            value={formData.first_name}
                            onChange={handleInputChange}
                            required
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <Label htmlFor="last_name">Last Name*</Label>
                          <Input 
                            id="last_name"
                            name="last_name"
                            value={formData.last_name}
                            onChange={handleInputChange}
                            required
                          />
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="date_of_birth">Date of Birth</Label>
                          <Input 
                            id="date_of_birth"
                            name="date_of_birth"
                            type="date"
                            value={formData.date_of_birth || ''}
                            onChange={handleInputChange}
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <Label htmlFor="gender">Gender</Label>
                          <Select 
                            value={formData.gender || ''} 
                            onValueChange={(value) => handleSelectChange('gender', value)}
                          >
                            <SelectTrigger id="gender">
                              <SelectValue placeholder="Select gender" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="female">Female</SelectItem>
                              <SelectItem value="male">Male</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        
                        <div className="space-y-2">
                          <Label htmlFor="skill_level">Skill Level</Label>
                          <Select 
                            value={formData.skill_level || ''} 
                            onValueChange={(value) => handleSelectChange('skill_level', value)}
                          >
                            <SelectTrigger id="skill_level">
                              <SelectValue placeholder="Select level" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="beginner">Beginner</SelectItem>
                              <SelectItem value="intermediate">Intermediate</SelectItem>
                              <SelectItem value="advanced">Advanced</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="email">Email</Label>
                          <Input 
                            id="email"
                            name="email"
                            type="email"
                            value={formData.email || ''}
                            onChange={handleInputChange}
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <Label htmlFor="phone">Phone</Label>
                          <Input 
                            id="phone"
                            name="phone"
                            value={formData.phone || ''}
                            onChange={handleInputChange}
                          />
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="parent_name">Parent/Guardian Name</Label>
                          <Input 
                            id="parent_name"
                            name="parent_name"
                            value={formData.parent_name || ''}
                            onChange={handleInputChange}
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <Label htmlFor="relationship">Relationship</Label>
                          <Input 
                            id="relationship"
                            name="relationship"
                            value={formData.relationship || ''}
                            onChange={handleInputChange}
                          />
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="address">Address</Label>
                        <Input 
                          id="address"
                          name="address"
                          value={formData.address || ''}
                          onChange={handleInputChange}
                        />
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="city">City</Label>
                          <Input 
                            id="city"
                            name="city"
                            value={formData.city || ''}
                            onChange={handleInputChange}
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <Label htmlFor="state">State</Label>
                          <Input 
                            id="state"
                            name="state"
                            value={formData.state || ''}
                            onChange={handleInputChange}
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <Label htmlFor="zip">ZIP Code</Label>
                          <Input 
                            id="zip"
                            name="zip"
                            value={formData.zip || ''}
                            onChange={handleInputChange}
                          />
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="medical_info">Medical Information</Label>
                        <Textarea 
                          id="medical_info"
                          name="medical_info"
                          className="min-h-[100px]"
                          value={formData.medical_info || ''}
                          onChange={handleInputChange}
                          placeholder="Enter any relevant medical information, allergies, or special needs"
                        />
                      </div>
                      
                      <div className="flex justify-end space-x-2 pt-4">
                        <Button 
                          type="button" 
                          variant="outline" 
                          onClick={handleCancel}
                        >
                          Cancel
                        </Button>
                        <Button 
                          type="submit"
                          disabled={isSubmitting}
                        >
                          {isSubmitting ? (
                            <>
                              <span className="mr-2">Saving...</span>
                              <div className="h-4 w-4 border-2 border-white border-t-transparent animate-spin rounded-full"></div>
                            </>
                          ) : (
                            <>
                              <Save className="mr-2 h-4 w-4" />
                              Save Changes
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  </form>
                ) : (
                  <div className="flex flex-col md:flex-row gap-6">
                    <div className="flex flex-col items-center justify-center p-4">
                      <Avatar className="h-24 w-24 mb-4">
                        {student.avatar_url ? (
                          <AvatarImage src={student.avatar_url} alt={`${student.first_name} ${student.last_name}`} className="object-cover" />
                        ) : (
                          <AvatarFallback className="text-2xl">
                            {getInitials(student.first_name, student.last_name)}
                          </AvatarFallback>
                        )}
                      </Avatar>
                      {student.skill_level && (
                        <Badge className="mt-2">{student.skill_level}</Badge>
                      )}
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
                      <div>
                        <p className="text-sm font-medium mb-1">Full Name</p>
                        <p className="text-lg">{student.first_name} {student.last_name}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium mb-1">Gender</p>
                        <p className="text-lg">{student.gender || 'Not specified'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium mb-1">Date of Birth</p>
                        <p className="text-lg">{student.date_of_birth || 'Not specified'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium mb-1">Age</p>
                        <p className="text-lg">{calculateAge(student.date_of_birth)} years</p>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {!isEditing && (
              <>
                <Card>
                  <CardHeader>
                    <CardTitle>Contact Information</CardTitle>
                    <CardDescription>Contact details for the student</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm font-medium mb-1">Email</p>
                        <p className="text-lg">{student.email || 'Not provided'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium mb-1">Phone</p>
                        <p className="text-lg">{student.phone || 'Not provided'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium mb-1">Parent/Guardian</p>
                        <p className="text-lg">{student.parent_name || 'Not provided'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium mb-1">Relationship</p>
                        <p className="text-lg">{student.relationship || 'Not specified'}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Address</CardTitle>
                    <CardDescription>Student's address information</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="md:col-span-2">
                        <p className="text-sm font-medium mb-1">Street Address</p>
                        <p className="text-lg">{student.address || 'Not provided'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium mb-1">City</p>
                        <p className="text-lg">{student.city || 'Not provided'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium mb-1">State</p>
                        <p className="text-lg">{student.state || 'Not provided'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium mb-1">ZIP Code</p>
                        <p className="text-lg">{student.zip || 'Not provided'}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Class Enrollments</CardTitle>
                    <CardDescription>Classes the student is registered for</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {loadingEnrollments ? (
                      <div className="flex justify-center py-6">
                        <div className="animate-spin h-6 w-6 border-4 border-primary border-t-transparent rounded-full"></div>
                      </div>
                    ) : enrollments.length === 0 ? (
                      <div className="text-center py-8 space-y-4">
                        <p className="text-muted-foreground">This student is not enrolled in any classes.</p>
                        <Button onClick={openEnrollmentDialog}>
                          <UserPlus className="mr-2 h-4 w-4" />
                          Enroll in Class
                        </Button>
                      </div>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Class Name</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead>Time</TableHead>
                            <TableHead>Instructor</TableHead>
                            <TableHead>Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {enrollments.map((enrollment) => (
                            <TableRow key={enrollment.id}>
                              <TableCell className="font-medium">{enrollment.class.name}</TableCell>
                              <TableCell>{formatDate(enrollment.class.date)}</TableCell>
                              <TableCell>{formatTime(enrollment.class.start_time)} - {formatTime(enrollment.class.end_time)}</TableCell>
                              <TableCell>
                                {enrollment.class.instructorDetails 
                                  ? getFullName(
                                      enrollment.class.instructorDetails.first_name, 
                                      enrollment.class.instructorDetails.last_name
                                    )
                                  : enrollment.class.instructor || 'Unknown'
                                }
                              </TableCell>
                              <TableCell>
                                <Button size="sm" variant="outline" asChild>
                                  <Link to={`/classes/${enrollment.class.id}/students`}>
                                    View Class
                                  </Link>
                                </Button>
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
                    <CardTitle>Event Registrations</CardTitle>
                    <CardDescription>Events the student has registered for</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {loadingEvents ? (
                      <div className="flex justify-center py-6">
                        <div className="animate-spin h-6 w-6 border-4 border-primary border-t-transparent rounded-full"></div>
                      </div>
                    ) : studentEvents.length === 0 ? (
                      <div className="text-center py-8 space-y-4">
                        <p className="text-muted-foreground">This student is not registered for any events.</p>
                      </div>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Event Name</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead>Time</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Location</TableHead>
                            <TableHead>Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {studentEvents.map((event) => {
                            // Parse start and end time from event_time string
                            const [startTime, endTime] = event.event_time.split(' - ');
                            
                            return (
                              <TableRow key={event.id}>
                                <TableCell className="font-medium">{event.event_name}</TableCell>
                                <TableCell>{formatDate(event.event_date)}</TableCell>
                                <TableCell>{formatTime(startTime)} - {formatTime(endTime)}</TableCell>
                                <TableCell>
                                  <Badge variant="outline">{formatEventType(event.event_type)}</Badge>
                                </TableCell>
                                <TableCell>{event.location}</TableCell>
                                <TableCell>
                                  <Button size="sm" variant="outline" asChild>
                                    <Link to={`/events/${event.event_id}`}>
                                      <Calendar className="mr-2 h-4 w-4" />
                                      View Event
                                    </Link>
                                  </Button>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    )}
                  </CardContent>
                </Card>

                {student.medical_info && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Medical Information</CardTitle>
                      <CardDescription>Important health-related notes</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <p>{student.medical_info}</p>
                    </CardContent>
                  </Card>
                )}
              </>
            )}
          </>
        )}
      </div>

      <Dialog open={isEnrollDialogOpen} onOpenChange={setIsEnrollDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Enroll Student in Class</DialogTitle>
            <DialogDescription>
              Select a class from the list below to enroll this student.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {loadingClasses ? (
              <div className="flex justify-center py-4">
                <div className="animate-spin h-6 w-6 border-4 border-primary border-t-transparent rounded-full"></div>
              </div>
            ) : classes.length === 0 ? (
              <>
                <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-md">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <svg className="h-5 w-5 text-yellow-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div className="ml-3">
                      <p className="text-sm text-yellow-700">
                        No classes available for future dates (on or after {new Date().toISOString().split('T')[0]}).
                      </p>
                    </div>
                  </div>
                </div>
                
                <div className="text-sm space-y-4 mt-2">
                  <div className="bg-gray-50 p-4 rounded-md">
                    <h4 className="font-medium mb-2">Available Classes Information</h4>
                    <ul className="list-disc pl-5 space-y-1 text-gray-600">
                      <li>Today's date: <span className="font-mono">{new Date().toISOString().split('T')[0]}</span></li>
                      <li>Gym ID: <span className="font-mono">{profile?.gym_id || 'Not available'}</span></li>
                      
                      {allClasses.length > 0 ? (
                        <>
                          <li>
                            Existing classes: {allClasses.length} total
                            <ul className="list-disc ml-4 mt-1">
                              {allClasses.map((cls, idx) => (
                                <li key={idx}>
                                  {cls.name}: {cls.date} 
                                  {cls.is_recurring ? 
                                    <span className="text-blue-500 ml-1 flex items-center text-xs">
                                      <RepeatIcon size={12} className="mr-1" />
                                      Recurring ({cls.day_of_week})
                                    </span> : 
                                    (cls.date < new Date().toISOString().split('T')[0] ? 
                                      <span className="text-gray-500 ml-1">(past date)</span> : 
                                      <span className="text-green-500 ml-1">(future date)</span>
                                    )
                                  }
                                </li>
                              ))}
                            </ul>
                          </li>
                          {classes.length === 0 && (
                            <li className="font-medium text-amber-700 mt-2">All existing classes are in the past or need day_of_week specified for recurring classes.</li>
                          )}
                        </>
                      ) : (
                        <li>No classes found for this gym.</li>
                      )}
                    </ul>
                  </div>
                  
                  <div className="bg-blue-50 border-l-4 border-blue-400 p-4 rounded-md">
                    <div className="flex">
                      <CalendarPlus className="h-5 w-5 text-blue-500" />
                      <div className="ml-3">
                        <p className="font-medium text-blue-700">What to do next?</p>
                        <p className="text-blue-600 mt-1">Create a new class with a date on or after {new Date().toISOString().split('T')[0]}.</p>
                        <div className="mt-3">
                          <Button 
                            asChild 
                            className="bg-blue-600 hover:bg-blue-700 text-white"
                          >
                            <Link to="/classes">
                              <CalendarPlus className="mr-2 h-4 w-4" />
                              Create a New Class
                            </Link>
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="class-select">Select Class</Label>
                <Select value={selectedClassId} onValueChange={setSelectedClassId}>
                  <SelectTrigger id="class-select" className="w-full">
                    <SelectValue placeholder="Choose a class" />
                  </SelectTrigger>
                  <SelectContent>
                    {classes.map((classOption) => (
                      <SelectItem key={classOption.id} value={classOption.id}>
                        {classOption.name}
                        {classOption.is_recurring && (
                          <span className="ml-1">- Recurring</span>
                        )}
                        {classOption.nextOccurrenceDate ? 
                          <span className="ml-1">(Next: {formatDate(classOption.nextOccurrenceDate)})</span> : 
                          <span className="ml-1">({formatDate(classOption.date)})</span>
                        } 
                        - {classOption.start_time} to {classOption.end_time}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEnrollDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleEnrollSubmit} disabled={classes.length === 0 || !selectedClassId}>
              {enrollLoading ? 'Enrolling...' : 'Enroll'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default StudentDetails;
