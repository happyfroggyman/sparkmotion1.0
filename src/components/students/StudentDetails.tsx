
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar } from 'lucide-react';
import { format } from 'date-fns';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

interface Student {
  id: string;
  first_name: string;
  last_name: string;
  dob: string | null;
  gym_id: string;
}

interface ClassEnrollment {
  class_id: string;
  class: {
    name: string;
    date: string;
    start_time: string;
    end_time: string;
  };
}

const StudentDetails: React.FC = () => {
  const { studentId } = useParams<{ studentId: string }>();
  const [student, setStudent] = useState<Student | null>(null);
  const [classes, setClasses] = useState<ClassEnrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (!studentId) {
      toast({
        title: "Error",
        description: "Student ID is missing.",
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    const fetchStudentDetails = async () => {
      setLoading(true);
      try {
        // Fetch student details
        const { data: studentData, error: studentError } = await supabase
          .from('students')
          .select('*')
          .eq('id', studentId)
          .single();

        if (studentError) throw studentError;

        setStudent(studentData);

        // First, get the classes the student is enrolled in
        const { data: enrollmentData, error: enrollmentError } = await supabase
          .from('enrollments')
          .select('class_id')
          .eq('student_id', studentId);

        if (enrollmentError) throw enrollmentError;
        
        console.log('Student enrollments:', enrollmentData);
        
        if (!enrollmentData || enrollmentData.length === 0) {
          setClasses([]);
          setLoading(false);
          return;
        }
        
        // Get the class IDs
        const classIds = enrollmentData.map(enrollment => enrollment.class_id);
        
        // Then fetch class details separately
        const { data: classData, error: classError } = await supabase
          .from('classes')
          .select('id, name, schedule')
          .in('id', classIds);
        
        if (classError) throw classError;
        
        // Parse the schedule string into date, start_time, and end_time
        const parsedClasses = classData?.map(classItem => {
          try {
            const schedule = JSON.parse(classItem?.schedule || '{}');
            return {
              class_id: classItem.id,
              class: {
                name: classItem.name || 'Unknown Class',
                date: schedule.date,
                start_time: schedule.start_time,
                end_time: schedule.end_time,
              }
            };
          } catch (error) {
            console.error("Error parsing schedule:", error);
            return {
              class_id: classItem.id,
              class: {
                name: classItem.name || 'Error Parsing Schedule',
                date: 'Error',
                start_time: 'Error',
                end_time: 'Error',
              }
            };
          }
        }) || [];

        console.log('Parsed class data:', parsedClasses);
        setClasses(parsedClasses);
      } catch (error: any) {
        console.error("Error fetching student details:", error);
        toast({
          title: "Error",
          description: "Failed to load student details.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchStudentDetails();
  }, [studentId, toast]);

  // Find the isClassEnrollment type predicate function and modify it
  function isClassEnrollment(item: any): item is ClassEnrollment {
    return (
      item.class && 
      typeof item.class === 'object' && 
      'name' in item.class && 
      'date' in item.class
    );
  }

  if (loading) {
    return (
      <div className="container py-6">
        <Card>
          <CardHeader>
            <CardTitle>Loading Student Details...</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="container py-6">
        <Card>
          <CardHeader>
            <CardTitle>Student Not Found</CardTitle>
          </CardHeader>
          <CardContent>
            <p>Student with ID {studentId} not found.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container py-6">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h1 className="text-2xl font-bold">{student.first_name} {student.last_name}</h1>
        </div>
        <Button variant="outline" onClick={() => navigate('/students')}>
          Back to Students
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Student Details</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="flex items-center space-x-2">
            <Calendar className="h-4 w-4" />
            <span>Date of Birth:</span>
            <span>{student.dob ? format(new Date(student.dob), 'MMMM dd, yyyy') : 'Not specified'}</span>
          </div>
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Enrolled Classes</CardTitle>
        </CardHeader>
        <CardContent>
          {classes.length === 0 ? (
            <p className="text-muted-foreground">Not enrolled in any classes.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Class Name</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Time</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {classes.map((enrollment) => (
                  isClassEnrollment(enrollment) ? (
                    <TableRow key={enrollment.class_id}>
                      <TableCell>{enrollment.class.name}</TableCell>
                      <TableCell>{format(new Date(enrollment.class.date), 'MMMM dd, yyyy')}</TableCell>
                      <TableCell>{enrollment.class.start_time} - {enrollment.class.end_time}</TableCell>
                    </TableRow>
                  ) : null
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default StudentDetails;
