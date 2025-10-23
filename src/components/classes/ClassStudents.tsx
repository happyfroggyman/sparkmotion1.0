import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getSupabase } from '@/lib/supabaseClient';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChevronLeft, Edit, UserPlus } from 'lucide-react';
import { EditClassDialog } from './EditClassDialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { Class } from '@/types/Class';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { formatTimeTo12Hour } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/contexts/AuthContext';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';

interface Student {
  id: string;
  first_name: string;
  last_name: string;
  date_of_birth?: string;
  skill_level?: string;
  avatar_url?: string; // Add avatar_url to the interface
}

interface Instructor {
  id: string;
  first_name: string;
  last_name: string;
}

const ClassStudents = () => {
  const { classId } = useParams<{ classId: string }>();
  const [classDetails, setClassDetails] = useState<Class | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [instructor, setInstructor] = useState<Instructor | null>(null);
  const [loading, setLoading] = useState(true);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [addStudentDialogOpen, setAddStudentDialogOpen] = useState(false);
  const [availableStudents, setAvailableStudents] = useState<Student[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [enrolling, setEnrolling] = useState(false);
  const [removeDialogOpen, setRemoveDialogOpen] = useState(false);
  const [studentToRemove, setStudentToRemove] = useState<{ id: string; name: string } | null>(null);
  const { toast } = useToast();
  const { profile } = useAuth();
  const navigate = useNavigate();

  // Use singleton Supabase client
  const supabase = getSupabase();

  useEffect(() => {
    const fetchClassDetails = async () => {
      try {
        // Fetch class details with age range
        console.log('Fetching class details for classId:', classId);
        const { data: classData, error: classError } = await supabase
          .from('classes')
          .select('*, class_types(name)')
          .eq('id', classId)
          .single();

        if (classError) {
          console.error('Error fetching class details:', classError);
          toast({
            title: 'Error',
            description: 'Could not fetch class details',
            variant: 'destructive',
          });
          return;
        }

        console.log('Class details fetched successfully:', classData);
        setClassDetails(classData as Class);

        // Fetch instructor information
        if (classData && classData.instructor) {
          const { data: instructorData, error: instructorError } = await supabase
            .from('users')
            .select('id, first_name, last_name')
            .eq('id', classData.instructor)
            .single();

          if (!instructorError && instructorData) {
            setInstructor(instructorData);
          }
        }

        // Fetch enrolled students through enrollments (only active)
        const { data: enrollmentsData, error: enrollmentsError } = await supabase
          .from('enrollments')
          .select('students(*)')
          .eq('class_id', classId)
          .eq('active', true);

        if (enrollmentsError) {
          console.error('Error fetching enrollments:', enrollmentsError);
          toast({
            title: 'Error',
            description: 'Could not fetch student enrollments',
            variant: 'destructive',
          });
          return;
        }

        // Log the raw data to understand its structure
        console.log('Raw enrollments data:', enrollmentsData);
        
        // Extract and flatten the student data properly
        if (enrollmentsData && enrollmentsData.length > 0) {
          // Extract all student objects from the nested structure
          const extractedStudents: Student[] = [];
          
          for (const enrollment of enrollmentsData) {
            if (enrollment.students && typeof enrollment.students === 'object') {
              // This is a single student object, not an array
              // Convert to unknown first to avoid type error
              const studentData = enrollment.students as unknown;
              const student = studentData as Student;
              
              if (student.id && student.first_name && student.last_name) {
                extractedStudents.push(student);
              }
            }
          }
          
          console.log('Extracted students:', extractedStudents);
          setStudents(extractedStudents);
        } else {
          setStudents([]);
        }

        // Fetch available students for enrollment
        await fetchAvailableStudents();
      } catch (error) {
        console.error('Unexpected error:', error);
        toast({
          title: 'Error',
          description: 'An unexpected error occurred',
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    };

    if (classId) {
      fetchClassDetails();
    }
  }, [classId, toast]);

  // Refetch data function to update the list without page reload
  const refetchData = async () => {
    if (!classId) return;

    try {
      // Fetch enrolled students through enrollments (only active)
      const { data: enrollmentsData, error: enrollmentsError } = await supabase
        .from('enrollments')
        .select('students(*)')
        .eq('class_id', classId)
        .eq('active', true);

      if (enrollmentsError) {
        console.error('Error fetching enrollments:', enrollmentsError);
        return;
      }

      // Extract and flatten the student data properly
      if (enrollmentsData && enrollmentsData.length > 0) {
        const extractedStudents: Student[] = [];
        
        for (const enrollment of enrollmentsData) {
          if (enrollment.students && typeof enrollment.students === 'object') {
            const studentData = enrollment.students as unknown;
            const student = studentData as Student;
            
            if (student.id && student.first_name && student.last_name) {
              extractedStudents.push(student);
            }
          }
        }
        
        setStudents(extractedStudents);
      } else {
        setStudents([]);
      }

      // Fetch available students for enrollment
      await fetchAvailableStudents();
    } catch (error) {
      console.error('Error refetching data:', error);
    }
  };

  // Fetch students available for enrollment (not already enrolled in this class)
  const fetchAvailableStudents = async () => {
    if (!profile?.gym_id || !classId) return;

    try {
      // First get all students in the gym
      const { data: allStudents, error: studentsError } = await supabase
        .from('students')
        .select('id, first_name, last_name')
        .eq('gym_id', profile.gym_id);

      if (studentsError) {
        console.error('Error fetching students:', studentsError);
        return;
      }

      // Get currently enrolled student IDs
      const { data: enrollments, error: enrollmentsError } = await supabase
        .from('enrollments')
        .select('student_id')
        .eq('class_id', classId)
        .eq('active', true);

      if (enrollmentsError) {
        console.error('Error fetching enrollments:', enrollmentsError);
        return;
      }

      const enrolledStudentIds = enrollments?.map(e => e.student_id) || [];
      
      // Filter out already enrolled students
      const available = allStudents?.filter(
        student => !enrolledStudentIds.includes(student.id)
      ) || [];

      setAvailableStudents(available);
    } catch (error) {
      console.error('Error fetching available students:', error);
    }
  };

  // Format date for display
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  // Format instructor name (handles both ID and direct name)
  const getInstructorName = () => {
    // If we've fetched the instructor data, display their name
    if (instructor) {
      return `${instructor.first_name} ${instructor.last_name}`;
    }
    
    // Otherwise, display the instructor field from the class record
    // which could be a name or ID depending on how it was stored
    return classDetails?.instructor || 'N/A';
  };

  // Format age range for display
  const getAgeRange = () => {
    if (!classDetails) return 'All ages';
    
    const minAge = classDetails.min_age;
    const maxAge = classDetails.max_age;
    
    if (minAge !== null && minAge !== undefined && maxAge !== null && maxAge !== undefined) {
      return `${minAge}-${maxAge} years`;
    } else if (minAge !== null && minAge !== undefined) {
      return `${minAge}+ years`;
    } else if (maxAge !== null && maxAge !== undefined) {
      return `Up to ${maxAge} years`;
    }
    return 'All ages';
  };

  // Get student initials for avatar fallback
  const getStudentInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  // Format price for display
  const formatPrice = (price?: number | null) => {
    if (!price || price === 0) return 'Free';
    return `$${price.toFixed(2)}`;
  };

  // Handle click on student row to navigate to student details
  const handleStudentClick = (studentId: string) => {
    navigate(`/students/${studentId}`);
  };

  // Handle going back to previous page
  const handleGoBack = () => {
    navigate(-1); // Navigate back to previous page
  };

  // Handle opening edit dialog
  const handleEditClass = () => {
    setEditDialogOpen(true);
  };

  // Handle successful edit to refresh data
  const handleEditSuccess = () => {
    // Refetch class details
    if (classId) {
      const fetchClassDetails = async () => {
        try {
          // Fetch class details with age range
          console.log('Refreshing class details for classId:', classId);
          const { data: classData, error: classError } = await supabase
            .from('classes')
            .select('*, class_types(name)')
            .eq('id', classId)
            .single();

          if (!classError && classData) {
            console.log('Class details refreshed successfully:', classData);
            setClassDetails(classData as Class);

            // Fetch instructor information if changed
            if (classData.instructor) {
              const { data: instructorData, error: instructorError } = await supabase
                .from('users')
                .select('id, first_name, last_name')
                .eq('id', classData.instructor)
                .single();

              if (!instructorError && instructorData) {
                setInstructor(instructorData);
              } else {
                setInstructor(null);
              }
            } else {
              setInstructor(null);
            }
          }
        } catch (error) {
          console.error('Error refreshing class details:', error);
        }
      };

      fetchClassDetails();
    }
  };

  // Handle adding student to class
  const handleAddStudent = async () => {
    if (!selectedStudentId || !classId || !profile?.gym_id) return;

    setEnrolling(true);
    try {
      // Create enrollment record
      const { error } = await supabase
        .from('enrollments')
        .insert({
          student_id: selectedStudentId,
          class_id: classId,
          gym_id: profile.gym_id,
          active: true
        });

      if (error) {
        throw error;
      }

      toast({
        title: 'Success',
        description: 'Student enrolled in class successfully',
      });

      // Refetch the data instead of reloading
      await refetchData();
    } catch (error) {
      console.error('Error enrolling student:', error);
      toast({
        title: 'Error',
        description: 'Failed to enroll student in class',
        variant: 'destructive',
      });
    } finally {
      setEnrolling(false);
      setAddStudentDialogOpen(false);
      setSelectedStudentId('');
    }
  };

  // Handle opening remove student dialog
  const handleRemoveStudent = (studentId: string, studentName: string) => {
    setStudentToRemove({ id: studentId, name: studentName });
    setRemoveDialogOpen(true);
  };

  // Handle confirming removal of student from class
  const confirmRemoveStudent = async () => {
    if (!studentToRemove?.id || !classId) return;

    try {
      // Soft delete: update enrollment to mark as inactive
      const { data, error } = await supabase
        .from('enrollments')
        .update({ 
          active: false, 
          drop_date: new Date().toISOString(),
          drop_reason: 'Removed by admin'
        })
        .eq('student_id', studentToRemove.id)
        .eq('class_id', classId)
        .eq('gym_id', profile?.gym_id || '')
        .eq('active', true)
        .select('id');

      if (error) throw error;

      if (!data || data.length === 0) {
        toast({
          title: 'No enrollment removed',
          description: 'No matching active enrollment found or permission denied.',
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Success',
          description: 'Student removed from class successfully',
        });

        // Refetch the data instead of reloading
        await refetchData();
      }
    } catch (error) {
      console.error('Error removing student:', error);
      toast({
        title: 'Error',
        description: 'Failed to remove student from class',
        variant: 'destructive',
      });
    } finally {
      setRemoveDialogOpen(false);
      setStudentToRemove(null);
    }
  };

  // Handle opening add student dialog
  const handleOpenAddStudentDialog = () => {
    setAddStudentDialogOpen(true);
    fetchAvailableStudents();
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex flex-col space-y-4">
          <div className="flex items-center space-x-2">
            <Button variant="outline" onClick={handleGoBack}>
              <ChevronLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
          </div>
          <div className="flex justify-center items-center p-12">
            <p>Loading class details...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!classDetails) {
    return (
      <DashboardLayout>
        <div className="flex flex-col space-y-4">
          <div className="flex items-center space-x-2">
            <Button variant="outline" onClick={handleGoBack}>
              <ChevronLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
          </div>
          <Card>
            <CardContent className="pt-6">
              <p>Class not found. The class may have been deleted or you don't have permission to view it.</p>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  const classType = classDetails.class_type_id && (classDetails as any).class_types ? (classDetails as any).class_types.name : 'N/A';

  return (
    <DashboardLayout>
      <div className="flex flex-col space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Class Details</h1>
          <div className="flex items-center space-x-2">
            <Button onClick={handleEditClass}>
              <Edit className="h-4 w-4 mr-2" />
              Edit Class
            </Button>
            <Button variant="outline" onClick={handleGoBack}>
              <ChevronLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Class Information</CardTitle>
            <CardDescription>Details about {classDetails.name}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium mb-1">Name</p>
                <p className="text-lg">{classDetails.name}</p>
              </div>
              <div>
                <p className="text-sm font-medium mb-1">Type</p>
                <p className="text-lg">{classType}</p>
              </div>
              <div>
                <p className="text-sm font-medium mb-1">Date</p>
                <p className="text-lg">
                  {classDetails.is_recurring 
                    ? `Every ${classDetails.day_of_week}` 
                    : formatDate(classDetails.date)}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium mb-1">Time</p>
                <p className="text-lg">{`${formatTimeTo12Hour(classDetails.start_time)} - ${formatTimeTo12Hour(classDetails.end_time)}`}</p>
              </div>
              <div>
                <p className="text-sm font-medium mb-1">Instructor</p>
                <p className="text-lg">{getInstructorName()}</p>
              </div>
              <div>
                <p className="text-sm font-medium mb-1">Age Range</p>
                <p className="text-lg">{getAgeRange()}</p>
              </div>
              <div>
                <p className="text-sm font-medium mb-1">Gender</p>
                <p className="text-lg">
                  {classDetails.gender === 'boys' ? "Boy's Class" : 
                   classDetails.gender === 'girls' ? "Girl's Class" : 
                   'Co-ed'}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium mb-1">Capacity</p>
                <p className="text-lg">{`${students.length} / ${classDetails.max_students} students`}</p>
              </div>
              <div>
                <p className="text-sm font-medium mb-1">Price</p>
                <p className="text-lg">{formatPrice(classDetails.price)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Enrolled Students</CardTitle>
                <CardDescription>Students currently enrolled in this class</CardDescription>
              </div>
              <Button onClick={handleOpenAddStudentDialog}>
                <UserPlus className="h-4 w-4 mr-2" />
                Add Student
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {students.length === 0 ? (
              <p className="text-center py-6 text-muted-foreground">No students enrolled in this class yet.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Date of Birth</TableHead>
                    <TableHead>Skill Level</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {students.map((student) => (
                    <TableRow 
                      key={student.id} 
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => handleStudentClick(student.id)}
                    >
                      <TableCell>
                        <div className="flex items-center space-x-3">
                          <Avatar className="h-8 w-8">
                            {student.avatar_url ? (
                              <AvatarImage 
                                src={student.avatar_url} 
                                alt={`${student.first_name} ${student.last_name}`} 
                              />
                            ) : (
                              <AvatarFallback>
                                {getStudentInitials(student.first_name, student.last_name)}
                              </AvatarFallback>
                            )}
                          </Avatar>
                          <span>{student.first_name} {student.last_name}</span>
                        </div>
                      </TableCell>
                      <TableCell>{student.date_of_birth || 'N/A'}</TableCell>
                      <TableCell>{student.skill_level || 'N/A'}</TableCell>
                      <TableCell>
                        <Button 
                          variant="destructive" 
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation(); // Prevent row click
                            handleRemoveStudent(student.id, `${student.first_name} ${student.last_name}`);
                          }}
                        >
                          Remove
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Edit Class Dialog */}
      <EditClassDialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        classData={classDetails}
        onSuccess={handleEditSuccess}
      />

      {/* Add Student Dialog */}
      <Dialog open={addStudentDialogOpen} onOpenChange={setAddStudentDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Student to Class</DialogTitle>
            <DialogDescription>
              Select a student to enroll in {classDetails?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Select Student</label>
              <Select value={selectedStudentId} onValueChange={setSelectedStudentId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a student" />
                </SelectTrigger>
                <SelectContent>
                  {availableStudents.map((student) => (
                    <SelectItem key={student.id} value={student.id}>
                      {student.first_name} {student.last_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setAddStudentDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleAddStudent}
                disabled={!selectedStudentId || enrolling}
              >
                {enrolling ? 'Enrolling...' : 'Enroll Student'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Remove Student Confirmation Dialog */}
      <AlertDialog open={removeDialogOpen} onOpenChange={setRemoveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Student from Class?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove {studentToRemove?.name} from {classDetails?.name}? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmRemoveStudent} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Remove Student
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
};

export default ClassStudents;
