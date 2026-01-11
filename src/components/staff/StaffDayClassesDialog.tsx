import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Users, Clock } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { formatTimeTo12Hour } from '@/lib/utils';

interface StaffDayClassesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  staffId: string;
  staffName: string;
  date: Date;
  gymId?: string;
}

interface ClassWithEnrollment {
  id: string;
  name: string;
  start_time: string;
  end_time: string;
  max_students: number | null;
  enrolled_count: number;
}

export function StaffDayClassesDialog({
  open,
  onOpenChange,
  staffId,
  staffName,
  date,
  gymId
}: StaffDayClassesDialogProps) {
  const dayOfWeekName = format(date, 'EEEE');
  
  const { data: classes, isLoading } = useQuery({
    queryKey: ['staff-day-classes', staffId, dayOfWeekName, gymId],
    queryFn: async (): Promise<ClassWithEnrollment[]> => {
      if (!gymId) return [];
      
      // Fetch classes where this staff member is the instructor for this day
      const { data: classesData, error: classesError } = await supabase
        .from('classes')
        .select('id, name, start_time, end_time, max_students, day_of_week')
        .eq('instructor', staffId)
        .eq('gym_id', gymId)
        .eq('day_of_week', dayOfWeekName)
        .order('start_time');
        
      if (classesError) {
        console.error('Error fetching classes:', classesError);
        throw classesError;
      }
      
      if (!classesData || classesData.length === 0) {
        return [];
      }
      
      // Get enrollment counts for each class
      const classesWithEnrollment = await Promise.all(
        classesData.map(async (classItem) => {
          const { count, error: countError } = await supabase
            .from('enrollments')
            .select('*', { count: 'exact', head: true })
            .eq('class_id', classItem.id);
            
          return {
            ...classItem,
            enrolled_count: countError ? 0 : (count || 0)
          };
        })
      );
      
      return classesWithEnrollment;
    },
    enabled: open && !!staffId && !!gymId
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            Classes for {staffName}
            <span className="block text-sm font-normal text-muted-foreground mt-1">
              {format(date, 'EEEE, MMMM d, yyyy')}
            </span>
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-3 mt-4">
          {isLoading ? (
            <>
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </>
          ) : classes && classes.length > 0 ? (
            classes.map((classItem) => (
              <div
                key={classItem.id}
                className="p-3 border rounded-lg bg-muted/30"
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-medium">{classItem.name}</h4>
                  <Badge variant="outline" className="flex items-center gap-1">
                    <Users className="h-3 w-3" />
                    {classItem.enrolled_count}/{classItem.max_students || '∞'}
                  </Badge>
                </div>
                <div className="flex items-center gap-1 mt-1 text-sm text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  {formatTimeTo12Hour(classItem.start_time)} - {formatTimeTo12Hour(classItem.end_time)}
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <p>No classes assigned to {staffName} on {dayOfWeekName}</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
