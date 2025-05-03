
import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Student } from '@/types/supabase';

export const ClassStudents = () => {
  const { id } = useParams<{ id: string }>();
  const { profile } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const gymId = profile?.gym_id;

  useEffect(() => {
    const fetchStudents = async () => {
      if (!id || !gymId) return;
      try {
        console.log(`Fetching students for class ${id} with gym_id ${gymId}`);
        
        // First verify the class belongs to the admin's gym
        const { data: classData, error: classError } = await supabase
          .from('classes')
          .select('gym_id')
          .eq('id', id)
          .eq('gym_id', gymId)
          .single();
        
        if (classError) {
          console.error('Error fetching class:', classError);
          toast({
            variant: 'destructive',
            title: 'Error',
            description: 'Could not verify class belongs to your gym',
          });
          setLoading(false);
          return;
        }
        
        if (!classData) {
          console.error('Class not found or does not belong to your gym');
          toast({
            variant: 'destructive',
            title: 'Access Denied',
            description: 'This class does not belong to your gym',
          });
          setLoading(false);
          return;
        }

        // Get enrollments for this specific class only
        const { data: enrollments, error: enrollmentsError } = await supabase
          .from('enrollments')
          .select('student_id')
          .eq('class_id', id);

        if (enrollmentsError) {
          console.error('Error fetching enrollments:', enrollmentsError);
          throw enrollmentsError;
        }

        if (!enrollments || enrollments.length === 0) {
          console.log('No enrollments found for this class');
          setStudents([]);
          setLoading(false);
          return;
        }

        // Get student IDs from enrollments for this class
        const studentIds = enrollments.map(enrollment => enrollment.student_id);
        console.log(`Found ${studentIds.length} enrolled students, IDs:`, studentIds);

        // Fetch students that match both the student IDs from enrollments AND the gym_id
        const { data: studentsData, error: studentsError } = await supabase
          .from('students')
          .select('*')
          .in('id', studentIds)
          .eq('gym_id', gymId);

        if (studentsError) {
          console.error('Error fetching students:', studentsError);
          throw studentsError;
        }

        console.log(`Successfully fetched ${studentsData?.length || 0} students from gym ${gymId} that are enrolled in class ${id}`);
        setStudents(studentsData || []);
      } catch (error) {
        console.error('Error in fetchStudents:', error);
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Failed to load students',
        });
      } finally {
        setLoading(false);
      }
    };

    fetchStudents();
  }, [id, gymId, toast]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Student Attendance</CardTitle>
        <CardDescription>Students enrolled in this class</CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full"></div>
          </div>
        ) : students.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground">No students are enrolled in this class from your gym.</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student Name</TableHead>
                <TableHead className="hidden md:table-cell">Details</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {students.map((student) => (
                <TableRow key={student.id}>
                  <TableCell className="font-medium">
                    {student.first_name} {student.last_name}
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {student.skill_level ? `Skill Level: ${student.skill_level}` : 'No skill level specified'}
                  </TableCell>
                  <TableCell>
                    <Button size="sm" variant="outline" asChild>
                      <Link to={`/students/${student.id}`}>
                        View Student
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
  );
};

export default ClassStudents;
