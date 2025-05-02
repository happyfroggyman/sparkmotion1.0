
import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import {
  Card, 
  CardHeader, 
  CardTitle, 
  CardDescription, 
  CardContent 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChevronLeft, UserPlus } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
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

interface ClassEnrollment {
  id: string;
  class: {
    id: string;
    name: string;
    start_time: string;
    end_time: string;
    date: string;
    instructor: string;
  };
}

interface ClassOption {
  id: string;
  name: string;
  date: string;
  start_time: string;
  end_time: string;
  instructor: string;
}

const StudentDetails = () => {
  const { studentId } = useParams<{ studentId: string }>();
  const { user, profile } = useAuth();
  const [student, setStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrollments, setEnrollments] = useState<ClassEnrollment[]>([]);
  const [loadingEnrollments, setLoadingEnrollments] = useState(true);
  const [loadingClasses, setLoadingClasses] = useState(false);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [allClasses, setAllClasses] = useState<ClassOption[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [isEnrollDialogOpen, setIsEnrollDialogOpen] = useState(false);
  const [enrollLoading, setEnrollLoading] = useState(false);
  const { toast } = useToast();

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

        // Step 3: Map enrollments to ClassEnrollment type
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
            },
          };
        }).filter((enrollment): enrollment is ClassEnrollment => enrollment !== null);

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

    fetchEnrollments();
  }, [studentId, toast]);

  // Fetch available classes for the dialog with improved debugging
  const fetchAvailableClasses = async () => {
    if (!profile?.gym_id) {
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

      // First, let's check if there are any classes at all in this gym
      const { data: allClassesData, error: allClassesError } = await supabase
        .from('classes')
        .select('id, name, date, start_time, end_time, instructor')
        .eq('gym_id', profile.gym_id)
        .limit(10);
        
      if (allClassesError) {
        throw allClassesError;
      }

      console.log('All classes in this gym (sample):', allClassesData);
      setAllClasses(allClassesData || []);

      // Now fetch only future classes for the select dropdown
      const { data, error } = await supabase
        .from('classes')
        .select('id, name, date, start_time, end_time, instructor')
        .eq('gym_id', profile.gym_id)
        .gte('date', todayFormatted) // Use the formatted date string for comparison
        .order('date', { ascending: true });

      if (error) {
        throw error;
      }
      
      console.log('Classes query results:', {
        gym_id: profile.gym_id,
        todayDate: todayFormatted,
        query: `SELECT id, name, date, start_time, end_time, instructor FROM classes WHERE gym_id = '${profile.gym_id}' AND date >= '${todayFormatted}' ORDER BY date ASC`,
        results: data,
        resultsCount: data?.length || 0
      });

      setClasses(data || []);
      
      // If no classes found with date filter, use already fetched allClasses to display debugging info
      if (!data || data.length === 0) {
        console.log('No classes found with date filtering.');
        
        // Log the date formats for debugging
        if (allClassesData && allClassesData.length > 0) {
          console.log('All class dates:', allClassesData.map(c => ({
            date: c.date,
            format: typeof c.date,
            isBeforeToday: new Date(c.date) < today
          })));
        }
      }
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
      // Insert the new enrollment
      const { error: insertError } = await supabase
        .from('enrollments')
        .insert({
          student_id: studentId,
          class_id: selectedClassId,
          gym_id: profile?.gym_id
        });

      if (insertError) {
        throw new Error("Failed to enroll student: " + insertError.message);
      }

      // Get the newly enrolled class details
      const { data: classData, error: classError } = await supabase
        .from('classes')
        .select('id, name, start_time, end_time, date, instructor')
        .eq('id', selectedClassId)
        .single();

      if (classError) {
        throw new Error("Failed to fetch class details: " + classError.message);
      }

      // Get the enrollment ID
      const { data: enrollmentData, error: enrollmentError } = await supabase
        .from('enrollments')
        .select('id')
        .eq('student_id', studentId)
        .eq('class_id', selectedClassId)
        .single();

      if (enrollmentError) {
        throw new Error("Failed to fetch enrollment details: " + enrollmentError.message);
      }

      // Add the new enrollment to the state
      const newEnrollment: ClassEnrollment = {
        id: enrollmentData.id,
        class: {
          id: classData.id,
          name: classData.name,
          start_time: classData.start_time,
          end_time: classData.end_time,
          date: classData.date,
          instructor: classData.instructor,
        }
      };

      setEnrollments(prev => [...prev, newEnrollment]);
      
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

  // Function to get initials from name
  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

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

  // Format date
  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch (e) {
      return dateString;
    }
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Student Details</h1>
          <Button variant="outline" asChild>
            <Link to="/students">
              <ChevronLeft className="h-4 w-4 mr-2" />
              Back to Students
            </Link>
          </Button>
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
              <CardHeader>
                <CardTitle>Personal Information</CardTitle>
                <CardDescription>Basic details about the student</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col md:flex-row gap-6">
                  <div className="flex flex-col items-center justify-center p-4">
                    <Avatar className="h-24 w-24 mb-4">
                      <AvatarFallback className="text-2xl">
                        {getInitials(student.first_name, student.last_name)}
                      </AvatarFallback>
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
              </CardContent>
            </Card>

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
                          <TableCell>{enrollment.class.start_time} - {enrollment.class.end_time}</TableCell>
                          <TableCell>{enrollment.class.instructor}</TableCell>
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
                <p className="text-center text-muted-foreground">No available classes found for future dates.</p>
                <div className="text-sm text-muted-foreground space-y-2 mt-2">
                  <p>Debugging information:</p>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>Gym ID: {profile?.gym_id || 'Not available'}</li>
                    <li>Today's Date: {new Date().toISOString().split('T')[0]}</li>
                    {allClasses.length > 0 ? (
                      <>
                        <li>All class dates: {allClasses.map(c => c.date).join(', ')}</li>
                        <li>Note: Classes with dates before today won't appear in the selection</li>
                      </>
                    ) : (
                      <li>No classes found for this gym.</li>
                    )}
                    <li>Make sure you have classes with dates in the future</li>
                    <li>Check that classes have the correct gym_id</li>
                  </ul>
                  <p className="mt-4">
                    <Link to="/classes" className="text-primary hover:underline">
                      Go to Classes page to create some
                    </Link>
                  </p>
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
                        {classOption.name} - {formatDate(classOption.date)} ({classOption.start_time} - {classOption.end_time})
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
            <Button onClick={handleEnrollSubmit} disabled={loadingClasses || !selectedClassId}>
              {enrollLoading ? 'Enrolling...' : 'Enroll'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default StudentDetails;
