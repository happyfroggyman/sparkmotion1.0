
import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { supabase } from '@/integrations/supabase/client';
import { 
  Card, 
  CardHeader, 
  CardTitle, 
  CardDescription, 
  CardContent,
  CardFooter 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { ArrowLeft } from 'lucide-react';

interface ClassDetails {
  id: string;
  name: string;
  date: string;
  start_time: string;
  end_time: string;
  instructor: string;
  max_students: number;
  class_types?: {
    name: string;
  };
}

interface Student {
  id: string;
  first_name: string;
  last_name: string;
  email?: string;
  phone?: string;
}

const ClassStudents = () => {
  const { classId } = useParams<{ classId: string }>();
  const [classDetails, setClassDetails] = useState<ClassDetails | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const fetchClassAndStudents = async () => {
      if (!classId) return;
      
      try {
        // Fetch class details
        const { data: classData, error: classError } = await supabase
          .from('classes')
          .select('id, name, date, start_time, end_time, instructor, max_students, class_types(name)')
          .eq('id', classId)
          .single();

        if (classError) {
          throw classError;
        }

        setClassDetails(classData);

        // Fetch students enrolled in this class
        const { data: enrollmentData, error: enrollmentError } = await supabase
          .from('enrollments')
          .select('student_id')
          .eq('class_id', classId);

        if (enrollmentError) {
          throw enrollmentError;
        }

        if (enrollmentData && enrollmentData.length > 0) {
          const studentIds = enrollmentData.map(enrollment => enrollment.student_id);
          
          const { data: studentsData, error: studentsError } = await supabase
            .from('students')
            .select('id, first_name, last_name, email, phone')
            .in('id', studentIds);

          if (studentsError) {
            throw studentsError;
          }

          setStudents(studentsData || []);
        }
      } catch (error: any) {
        console.error('Error fetching data:', error.message);
        toast({
          title: "Error",
          description: "Failed to load class details and students. Please try again.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchClassAndStudents();
  }, [classId, toast]);

  const formatDate = (dateString: string) => {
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
      <div className="mb-6">
        <Link to="/classes" className="inline-flex items-center mb-4 text-primary hover:underline">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Classes
        </Link>
        <h1 className="text-3xl font-bold">Class Details</h1>
        {classDetails && (
          <p className="text-muted-foreground">{classDetails.name}</p>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
        </div>
      ) : !classDetails ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <p className="text-lg text-muted-foreground">Class not found</p>
              <Button asChild className="mt-4">
                <Link to="/classes">Return to Classes</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Class Information</CardTitle>
              <CardDescription>Details about the class</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Class Name</p>
                  <p className="text-base font-medium">{classDetails.name}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Class Type</p>
                  <p className="text-base font-medium">{classDetails.class_types?.name || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Date</p>
                  <p className="text-base font-medium">{formatDate(classDetails.date)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Time</p>
                  <p className="text-base font-medium">{classDetails.start_time} - {classDetails.end_time}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Instructor</p>
                  <p className="text-base font-medium">{classDetails.instructor}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Maximum Students</p>
                  <p className="text-base font-medium">{classDetails.max_students}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Enrolled Students ({students.length})</CardTitle>
              <CardDescription>Students registered for this class</CardDescription>
            </CardHeader>
            <CardContent>
              {students.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <p>No students enrolled in this class yet.</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Phone</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {students.map((student) => (
                      <TableRow key={student.id}>
                        <TableCell className="font-medium">
                          {student.first_name} {student.last_name}
                        </TableCell>
                        <TableCell>{student.email || 'N/A'}</TableCell>
                        <TableCell>{student.phone || 'N/A'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
            <CardFooter>
              <p className="text-sm text-muted-foreground">
                {students.length} of {classDetails.max_students} spots filled
              </p>
            </CardFooter>
          </Card>
        </>
      )}
    </DashboardLayout>
  );
};

export default ClassStudents;
