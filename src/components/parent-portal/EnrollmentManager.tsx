
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { formatTime, formatDate } from "@/utils/enrollment";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { EnrollmentDetailsDialog } from "./EnrollmentDetailsDialog";

interface Enrollment {
  id: string;
  className: string;
  student: string;
  studentId: string;
  schedule: string;
  startDate: string;
  endDate: string;
  status: string;
  classId: string;
  instructor?: string;
  classTypeId?: string;
  minAge?: number;
  maxAge?: number;
  maxStudents?: number;
  currentEnrollment?: number;
}

export function EnrollmentManager() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedEnrollment, setSelectedEnrollment] = useState<Enrollment | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  // Use React Query for better data management and automatic refetching
  const { data: enrollments = [], isLoading: loading, error } = useQuery({
    queryKey: ['enrollments', profile?.id],
    queryFn: async () => {
      if (!profile?.id) return [];

      // First, get all students associated with this parent
      const { data: students, error: studentError } = await supabase
        .from('students')
        .select('id, first_name, last_name')
        .eq('parent_id', profile.id);
        
      if (studentError) throw studentError;
      
      if (!students || students.length === 0) return [];

      // Now get all enrollments for these students
      const studentIds = students.map(student => student.id);
      
      const { data: enrollmentData, error: enrollmentError } = await supabase
        .from('enrollments')
        .select(`
          id, 
          start_date,
          end_date,
          student_id,
          class_id,
          active
        `)
        .in('student_id', studentIds)
        .eq('active', true);
        
      if (enrollmentError) throw enrollmentError;
      
      if (!enrollmentData || enrollmentData.length === 0) return [];

      // Fetch class details with additional information
      const classIds = enrollmentData.map(enrollment => enrollment.class_id);
      
      const { data: classesData, error: classesError } = await supabase
        .from('classes')
        .select(`
          id,
          name,
          day_of_week,
          start_time,
          end_time,
          instructor,
          class_type_id,
          min_age,
          max_age,
          max_students
        `)
        .in('id', classIds);
        
      if (classesError) throw classesError;

      // Fetch enrollment counts for all classes
      const { data: enrollmentCounts, error: countError } = await supabase
        .from('enrollments')
        .select('class_id')
        .in('class_id', classIds)
        .eq('active', true);
        
      if (countError) throw countError;

      // Create a map of enrollment counts by class_id
      const enrollmentCountMap = {};
      enrollmentCounts?.forEach(enrollment => {
        const classId = enrollment.class_id;
        enrollmentCountMap[classId] = (enrollmentCountMap[classId] || 0) + 1;
      });
      
      // Create a map of class details for easy lookup
      const classMap = {};
      classesData.forEach(cls => {
        classMap[cls.id] = cls;
      });
      
      // Transform the data into the format we need
      return enrollmentData.map(enrollment => {
        // Find the student for this enrollment
        const student = students.find(s => s.id === enrollment.student_id);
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
          studentId: enrollment.student_id,
          schedule,
          startDate: formatDate(enrollment.start_date),
          endDate: enrollment.end_date ? formatDate(enrollment.end_date) : 'Ongoing',
          status: isEnrollmentActive(enrollment.end_date) ? 'active' : 'inactive',
          classId: enrollment.class_id,
          instructor: classDetails?.instructor,
          classTypeId: classDetails?.class_type_id,
          minAge: classDetails?.min_age,
          maxAge: classDetails?.max_age,
          maxStudents: classDetails?.max_students,
          currentEnrollment: enrollmentCountMap[enrollment.class_id] || 0
        };
      });
    },
    enabled: !!profile?.id,
    staleTime: 0, // Always refetch to ensure fresh data after payments
    refetchOnWindowFocus: true, // Refetch when tab becomes active
    refetchOnMount: true, // Always refetch when component mounts
  });

  useEffect(() => {
    if (error) {
      console.error('Error fetching enrollments:', error.message);
      toast({
        title: "Error",
        description: "Failed to fetch enrollments. Please try again.",
        variant: "destructive"
      });
    }
  }, [error, toast]);

  // Helper function to check if enrollment is active based on end date
  const isEnrollmentActive = (endDate: string | null) => {
    if (!endDate) return true; // If no end date, consider it active
    const today = new Date();
    const end = new Date(endDate);
    return end >= today;
  };

  const handleRowClick = (enrollment: Enrollment) => {
    setSelectedEnrollment(enrollment);
    setDialogOpen(true);
  };

  return (
    <>
      <Card>
        <CardHeader><CardTitle>Your Class Enrollments</CardTitle></CardHeader>
        <CardContent>
          {loading ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (<div key={i} className="h-48 bg-secondary/50 animate-pulse rounded-lg" />))}
            </div>
          ) : !enrollments || enrollments.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground text-lg mb-4">You have no active class enrollments.</p>
              <p className="text-sm text-muted-foreground">Visit the Classes tab to browse available classes</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {enrollments.map((enrollment) => (
                <Card key={enrollment.id} className="cursor-pointer hover:shadow-lg transition-all hover:-translate-y-1" onClick={() => { setSelectedEnrollment(enrollment); setDialogOpen(true); }}>
                  <CardContent className="p-6">
                    <div className="mb-4">
                      <h3 className="font-bold text-lg mb-1">{enrollment.className}</h3>
                      <p className="text-sm text-muted-foreground">{enrollment.student}</p>
                    </div>
                    <div className="space-y-2 mb-4">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Schedule</span>
                        <span className="font-medium">{enrollment.schedule}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Start Date</span>
                        <span>{enrollment.startDate}</span>
                      </div>
                    </div>
                    <div className="pt-3 border-t">
                      <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${enrollment.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                        {enrollment.status.charAt(0).toUpperCase() + enrollment.status.slice(1)}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      <EnrollmentDetailsDialog open={dialogOpen} onOpenChange={setDialogOpen} enrollment={selectedEnrollment} />
    </>
  );
              <TableHeader>
                <TableRow>
                  <TableHead>Class</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Schedule</TableHead>
                  <TableHead>Start Date</TableHead>
                  <TableHead>End Date</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {enrollments.map((enrollment) => (
                  <TableRow 
                    key={enrollment.id}
                    className="cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => handleRowClick(enrollment)}
                  >
                    <TableCell className="font-medium">{enrollment.className}</TableCell>
                    <TableCell>{enrollment.student}</TableCell>
                    <TableCell>{enrollment.schedule}</TableCell>
                    <TableCell>{enrollment.startDate}</TableCell>
                    <TableCell>{enrollment.endDate}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        enrollment.status === 'active' ? 'bg-success/10 text-success-foreground' : 'bg-muted text-muted-foreground'
                      }`}>
                        {enrollment.status.charAt(0).toUpperCase() + enrollment.status.slice(1)}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <EnrollmentDetailsDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        enrollment={selectedEnrollment}
      />
    </div>
  );
}
