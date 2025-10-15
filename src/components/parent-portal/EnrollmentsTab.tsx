import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Calendar, Clock, User, BookOpen } from "lucide-react";

interface Enrollment {
  id: string;
  className: string;
  student: string;
  schedule: string;
  startDate: string;
  endDate: string;
  status: string;
}

export function EnrollmentsTab() {
  const { profile } = useAuth();
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const fetchEnrollments = async () => {
      if (!profile?.id) return;
      
      setLoading(true);
      try {
        // Get all students for this parent
        const { data: students, error: studentError } = await supabase
          .from('students')
          .select('id, first_name, last_name')
          .eq('parent_id', profile.id);
          
        if (studentError) throw studentError;
        
        if (students && students.length > 0) {
          const studentIds = students.map(student => student.id);
          
          // Get enrollments for these students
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
            .eq('active', true)
            .order('start_date', { ascending: false });
            
          if (enrollmentError) throw enrollmentError;
          
          // Get class details
          const classIds = enrollmentData?.map(enrollment => enrollment.class_id) || [];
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
          
          // Create lookup maps
          const classMap = Object.fromEntries(
            classesData?.map(cls => [cls.id, cls]) || []
          );
          
          const studentMap = Object.fromEntries(
            students.map(s => [s.id, `${s.first_name} ${s.last_name}`])
          );
          
          // Format enrollments
          const formattedEnrollments = enrollmentData?.map(enrollment => {
            const classDetails = classMap[enrollment.class_id];
            const schedule = classDetails?.day_of_week ? 
              `${classDetails.day_of_week}s, ${formatTime(classDetails.start_time)} - ${formatTime(classDetails.end_time)}` : 
              'Schedule not available';
            
            return {
              id: enrollment.id,
              className: classDetails?.name || 'Unknown Class',
              student: studentMap[enrollment.student_id] || 'Unknown Student',
              schedule,
              startDate: formatDate(enrollment.start_date),
              endDate: enrollment.end_date ? formatDate(enrollment.end_date) : 'Ongoing',
              status: enrollment.active && isEnrollmentActive(enrollment.end_date) ? 'active' : 'inactive'
            };
          }) || [];
          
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
        setEnrollments([]);
      } finally {
        setLoading(false);
      }
    };
    
    fetchEnrollments();
  }, [profile?.id, toast]);
  
  const isEnrollmentActive = (endDate: string | null) => {
    if (!endDate) return true;
    const today = new Date();
    const end = new Date(endDate);
    return end >= today;
  };
  
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };
  
  const formatTime = (timeString: string) => {
    if (!timeString) return '';
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours, 10);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (enrollments.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>No Enrollments Found</CardTitle>
          <CardDescription>
            Your children don't have any enrollments yet. Visit the "Enroll in Classes" tab to get started!
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const activeEnrollments = enrollments.filter(e => e.status === 'active');
  const inactiveEnrollments = enrollments.filter(e => e.status === 'inactive');

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">Class Enrollments</h2>
        <p className="text-muted-foreground">
          View all current and past class enrollments for your children
        </p>
      </div>

      {activeEnrollments.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-xl font-semibold">Active Enrollments</h3>
          <div className="grid gap-4 md:grid-cols-2">
            {activeEnrollments.map((enrollment) => (
              <Card key={enrollment.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <CardTitle className="text-lg">{enrollment.className}</CardTitle>
                      <CardDescription className="flex items-center gap-1">
                        <User className="h-3 w-3" />
                        {enrollment.student}
                      </CardDescription>
                    </div>
                    <Badge variant="default" className="bg-green-500">Active</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="h-4 w-4" />
                    <span>{enrollment.schedule}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    <span>{enrollment.startDate} - {enrollment.endDate}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {inactiveEnrollments.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-xl font-semibold">Past Enrollments</h3>
          <div className="grid gap-4 md:grid-cols-2">
            {inactiveEnrollments.map((enrollment) => (
              <Card key={enrollment.id} className="opacity-75">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <CardTitle className="text-lg">{enrollment.className}</CardTitle>
                      <CardDescription className="flex items-center gap-1">
                        <User className="h-3 w-3" />
                        {enrollment.student}
                      </CardDescription>
                    </div>
                    <Badge variant="secondary">Ended</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="h-4 w-4" />
                    <span>{enrollment.schedule}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    <span>{enrollment.startDate} - {enrollment.endDate}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
