import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, MapPin, User, Users } from 'lucide-react';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';

interface Enrollment {
  id: string;
  created_at: string;
  start_date: string;
  end_date: string | null;
  class: {
    id: string;
    name: string;
    start_time: string;
    end_time: string;
    day_of_week: string;
    instructor: string;
    max_students: number;
  };
  student: {
    id: string;
    first_name: string;
    last_name: string;
  };
}

interface ActiveEnrollmentsProps {
  onNavigateToTab?: (tabValue: string) => void;
}

export function ActiveEnrollments({ onNavigateToTab }: ActiveEnrollmentsProps) {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchActiveEnrollments = async () => {
      if (!user?.id || !profile?.gym_id) return;

      setLoading(true);
      setError(null);

      try {
        // First get the parent's students
        const { data: students, error: studentsError } = await supabase
          .from('students')
          .select('id, first_name, last_name')
          .eq('parent_id', user.id)
          .eq('gym_id', profile.gym_id);

        if (studentsError) throw studentsError;

        if (!students || students.length === 0) {
          setEnrollments([]);
          setLoading(false);
          return;
        }

        const studentIds = students.map(s => s.id);

        // Get active enrollments for the parent's students
        const { data: enrollmentsData, error: enrollmentsError } = await supabase
          .from('enrollments')
          .select(`
            id,
            created_at,
            start_date,
            end_date,
            class_id,
            student_id
          `)
          .in('student_id', studentIds)
          .eq('gym_id', profile.gym_id)
          .or('end_date.is.null,end_date.gte.' + new Date().toISOString().split('T')[0]);

        if (enrollmentsError) throw enrollmentsError;

        // Get class details for each enrollment
        const classIds = [...new Set(enrollmentsData?.map(e => e.class_id) || [])];
        const { data: classesData, error: classesError } = await supabase
          .from('classes')
          .select('id, name, start_time, end_time, day_of_week, instructor, max_students')
          .in('id', classIds);

        if (classesError) throw classesError;

        // Transform the data to match our interface
        const formattedEnrollments: Enrollment[] = (enrollmentsData || []).map(enrollment => {
          const classData = classesData?.find(c => c.id === enrollment.class_id);
          return {
            id: enrollment.id,
            created_at: enrollment.created_at,
            start_date: enrollment.start_date,
            end_date: enrollment.end_date,
            class: classData || {
              id: enrollment.class_id,
              name: 'Unknown Class',
              start_time: '00:00',
              end_time: '00:00',
              day_of_week: '',
              instructor: 'Unknown',
              max_students: 0
            },
            student: students.find(s => s.id === enrollment.student_id) || { id: '', first_name: 'Unknown', last_name: '' }
          };
        });

        setEnrollments(formattedEnrollments);
      } catch (err: any) {
        console.error('Error fetching active enrollments:', err);
        setError('Failed to load enrollments');
        toast({
          title: "Error",
          description: "Failed to load active enrollments",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    };

    fetchActiveEnrollments();
  }, [user?.id, profile?.gym_id, toast]);

  const formatDayOfWeek = (day: string | null) => {
    if (!day) return 'TBD';
    return day.charAt(0).toUpperCase() + day.slice(1).toLowerCase();
  };

  const formatTime = (time: string) => {
    try {
      const [hours, minutes] = time.split(':');
      const date = new Date();
      date.setHours(parseInt(hours), parseInt(minutes));
      return format(date, 'h:mm a');
    } catch {
      return time;
    }
  };

  const getEnrollmentStatus = (enrollment: Enrollment) => {
    const today = new Date();
    const startDate = new Date(enrollment.start_date);
    const endDate = enrollment.end_date ? new Date(enrollment.end_date) : null;

    if (startDate > today) {
      return { status: 'upcoming', label: 'Upcoming', variant: 'secondary' as const };
    } else if (!endDate || endDate >= today) {
      return { status: 'active', label: 'Active', variant: 'default' as const };
    } else {
      return { status: 'expired', label: 'Expired', variant: 'destructive' as const };
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Active Enrollments
          </CardTitle>
          <CardDescription>Your children's current class enrollments</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center p-6">
            <p className="text-muted-foreground">Loading enrollments...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Active Enrollments
          </CardTitle>
          <CardDescription>Your children's current class enrollments</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center p-6">
            <p className="text-destructive">{error}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Active Enrollments
            </CardTitle>
            <CardDescription>Your children's current class enrollments</CardDescription>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold">{enrollments.length}</div>
            <p className="text-xs text-muted-foreground">Total enrollments</p>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {enrollments.length === 0 ? (
          <div className="text-center py-6">
            <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
            <h3 className="text-lg font-medium mb-2">No Active Enrollments</h3>
            <p className="text-muted-foreground mb-4">
              You don't have any active class enrollments yet.
            </p>
            <Button 
              onClick={() => onNavigateToTab?.('enrollment')}
              variant="outline"
            >
              Enroll in a Class
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {enrollments.map((enrollment) => {
              const statusInfo = getEnrollmentStatus(enrollment);
              
              return (
                <div key={enrollment.id} className="p-4 border rounded-lg space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-semibold text-lg">{enrollment.class.name}</h4>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <User className="h-4 w-4" />
                        <span>{enrollment.student.first_name} {enrollment.student.last_name}</span>
                      </div>
                    </div>
                    <Badge variant={statusInfo.variant}>
                      {statusInfo.label}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Calendar className="h-4 w-4" />
                      <span>{formatDayOfWeek(enrollment.class.day_of_week)}</span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Clock className="h-4 w-4" />
                      <span>
                        {formatTime(enrollment.class.start_time)} - {formatTime(enrollment.class.end_time)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <User className="h-4 w-4" />
                      <span>Instructor: {enrollment.class.instructor}</span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Users className="h-4 w-4" />
                      <span>Max Students: {enrollment.class.max_students}</span>
                    </div>
                  </div>

                  <div className="text-xs text-muted-foreground pt-2 border-t">
                    <div className="flex justify-between">
                      <span>Started: {format(new Date(enrollment.start_date), 'MMM dd, yyyy')}</span>
                      {enrollment.end_date && (
                        <span>Ends: {format(new Date(enrollment.end_date), 'MMM dd, yyyy')}</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            
            <div className="pt-4 border-t">
              <Button 
                onClick={() => onNavigateToTab?.('enrollment')}
                variant="outline"
                className="w-full"
              >
                Enroll in Another Class
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}