
import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';

interface Student {
  id: string;
  first_name: string;
  last_name: string;
}

interface ClassDetails {
  id: string;
  name: string;
  date: string;
  class_types: {
    name: string;
  };
}

const ClassStudents = () => {
  const { classId } = useParams<{ classId: string }>();
  const [classDetails, setClassDetails] = useState<ClassDetails | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const fetchClassDetailsAndStudents = async () => {
      try {
        // Fetch class details
        const { data: classData, error: classError } = await supabase
          .from('classes')
          .select('id, name, date, class_types(name)')
          .eq('id', classId)
          .single();

        if (classError) {
          console.error('Error fetching class details:', classError);
          toast({
            title: "Error",
            description: "Could not load class details",
            variant: "destructive"
          });
          return;
        }

        setClassDetails(classData);

        // Fetch students enrolled in the class
        const { data: enrollmentData, error: enrollmentError } = await supabase
          .from('enrollments')
          .select('student_id')
          .eq('class_id', classId);

        if (enrollmentError) {
          console.error('Error fetching enrollments:', enrollmentError);
          toast({
            title: "Error",
            description: "Could not load enrollment data",
            variant: "destructive"
          });
          return;
        }

        if (enrollmentData.length === 0) {
          setStudents([]);
          setIsLoading(false);
          return;
        }

        // Extract student IDs from enrollments
        const studentIds = enrollmentData.map(enrollment => enrollment.student_id);

        // Fetch student details
        const { data: studentData, error: studentError } = await supabase
          .from('students')
          .select('id, first_name, last_name')
          .in('id', studentIds);

        if (studentError) {
          console.error('Error fetching students:', studentError);
          toast({
            title: "Error",
            description: "Could not load student data",
            variant: "destructive"
          });
          return;
        }

        setStudents(studentData || []);
      } catch (error) {
        console.error('Error fetching class students:', error);
        toast({
          title: "Error",
          description: "An unexpected error occurred",
          variant: "destructive"
        });
      } finally {
        setIsLoading(false);
      }
    };

    if (classId) {
      fetchClassDetailsAndStudents();
    }
  }, [classId, toast]);

  return (
    <DashboardLayout>
      <div className="container py-6">
        <div className="flex items-center gap-4 mb-6">
          <Link to="/classes">
            <Button variant="outline" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Classes
            </Button>
          </Link>
          <h1 className="text-3xl font-bold">
            {isLoading ? 'Loading...' : classDetails ? `Students in ${classDetails.name}` : 'Class Not Found'}
          </h1>
        </div>

        {!isLoading && classDetails && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Class Details</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Class Name</p>
                  <p className="font-medium">{classDetails.name}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Date</p>
                  <p className="font-medium">{new Date(classDetails.date).toLocaleDateString()}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Type</p>
                  <p className="font-medium">{classDetails.class_types?.name || 'Not specified'}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {isLoading ? (
          <div className="flex justify-center items-center p-12">
            <p>Loading student data...</p>
          </div>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Enrolled Students</CardTitle>
            </CardHeader>
            <CardContent>
              {students.length === 0 ? (
                <div className="text-center py-6">
                  <p>No students enrolled in this class.</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>First Name</TableHead>
                      <TableHead>Last Name</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {students.map((student) => (
                      <TableRow key={student.id}>
                        <TableCell>{student.first_name}</TableCell>
                        <TableCell>{student.last_name}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default ClassStudents;
