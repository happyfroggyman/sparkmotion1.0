import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";

interface StudentDropListDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  gymId: string;
  period: string;
  periodType: 'week' | 'month' | 'year';
}

export const StudentDropListDialog = ({
  open,
  onOpenChange,
  gymId,
  period,
  periodType
}: StudentDropListDialogProps) => {
  const { data: students, isLoading } = useQuery({
    queryKey: ['dropped-students', gymId, period, periodType],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('enrollments')
        .select(`
          id,
          drop_date,
          drop_reason,
          students (
            id,
            first_name,
            last_name,
            avatar_url,
            date_of_birth
          ),
          classes (
            name
          )
        `)
        .eq('gym_id', gymId)
        .not('drop_date', 'is', null);

      if (error) throw error;

      // Filter by period client-side
      return (data || []).filter(enrollment => {
        if (!enrollment.drop_date) return false;
        const dropDate = new Date(enrollment.drop_date);
        
        if (periodType === 'year') {
          const year = dropDate.getFullYear().toString();
          return year === period;
        } else if (periodType === 'month') {
          const [year, month] = period.split('-');
          return dropDate.getFullYear() === parseInt(year) && 
                 (dropDate.getMonth() + 1) === parseInt(month);
        } else if (periodType === 'week') {
          // Match format like "2025-W01"
          const [yearStr, weekStr] = period.split('-W');
          const year = parseInt(yearStr);
          const targetWeek = parseInt(weekStr);
          
          const d = new Date(Date.UTC(dropDate.getFullYear(), dropDate.getMonth(), dropDate.getDate()));
          const dayNum = d.getUTCDay() || 7;
          d.setUTCDate(d.getUTCDate() + 4 - dayNum);
          const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
          const weekNum = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
          
          return d.getUTCFullYear() === year && weekNum === targetWeek;
        }
        return false;
      });
    },
    enabled: open && !!gymId
  });

  const formatPeriodLabel = (period: string) => {
    if (periodType === 'year') return period;
    if (periodType === 'month') {
      const [year, month] = period.split('-');
      return format(new Date(parseInt(year), parseInt(month) - 1), 'MMMM yyyy');
    }
    if (periodType === 'week') {
      return `Week ${period.split('-W')[1]}, ${period.split('-W')[0]}`;
    }
    return period;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Students Who Dropped - {formatPeriodLabel(period)}</DialogTitle>
        </DialogHeader>
        
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="flex items-center gap-4">
                <Skeleton className="h-12 w-12 rounded-full" />
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-4 w-[200px]" />
                  <Skeleton className="h-3 w-[150px]" />
                </div>
              </div>
            ))}
          </div>
        ) : students && students.length > 0 ? (
          <div className="space-y-4">
            {students.map(enrollment => (
              <div key={enrollment.id} className="flex items-center gap-4 p-4 border rounded-lg">
                <Avatar className="h-12 w-12">
                  <AvatarImage src={enrollment.students?.avatar_url || ''} />
                  <AvatarFallback>
                    {enrollment.students?.first_name?.[0]}{enrollment.students?.last_name?.[0]}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <p className="font-medium">
                    {enrollment.students?.first_name} {enrollment.students?.last_name}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Class: {enrollment.classes?.name || 'N/A'}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Dropped: {format(new Date(enrollment.drop_date!), 'MMM dd, yyyy')}
                  </p>
                  {enrollment.drop_reason && (
                    <p className="text-sm text-muted-foreground">
                      Reason: {enrollment.drop_reason}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-muted-foreground py-8">
            No students dropped during this period
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
};
