import { useState } from 'react';
import { addDays, eachDayOfInterval, format, isSameDay, startOfWeek, endOfWeek } from 'date-fns';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Label } from '@/components/ui/label';
import { Calendar, Clock, Pencil, Plus } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/types/supabase';
import { StaffScheduleEditor } from './StaffScheduleEditor';
import { StaffScheduleForm } from './StaffScheduleForm';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { formatTimeTo12Hour } from '@/lib/utils';

type Staff = {
  id: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  email: string;
};

type Schedule = {
  id: string;
  staff_id: string;
  date: string;
  start_date: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  class_id?: string | null;
  class_name?: string;
};

const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function StaffScheduling() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [editingSchedule, setEditingSchedule] = useState<Schedule | null>(null);
  const [showScheduleForm, setShowScheduleForm] = useState(false);
  const { toast } = useToast();
  const { profile } = useAuth();
  
  const startDate = startOfWeek(currentDate, { weekStartsOn: 1 }); // Monday
  const endDate = endOfWeek(currentDate, { weekStartsOn: 1 }); // Sunday
  
  // Get the days of the current week
  const days = eachDayOfInterval({ start: startDate, end: endDate });
  
  // Staff query - Fetch from users table with role='staff' and matching gym_id
  const { data: staff, isLoading: staffLoading } = useQuery({
    queryKey: ['staff-members', profile?.gym_id],
    queryFn: async () => {
      if (!profile?.gym_id) {
        throw new Error('Gym ID not found');
      }

      console.log("Fetching staff for scheduling from users table with gym_id:", profile.gym_id);
      
      const { data, error } = await supabase
        .from('users')
        .select('id, first_name, last_name, email, role')
        .eq('role', 'staff')
        .eq('gym_id', profile.gym_id)
        .order('last_name');
        
      if (error) {
        console.error('Error fetching staff for scheduling:', error);
        throw error;
      }
      
      console.log("Fetched staff data for scheduling:", data);
      return data as Staff[];
    },
    enabled: !!profile?.gym_id,
  });
  
  // Schedules query - Fixed to handle the relationship properly
  const { data: schedules, isLoading: schedulesLoading, refetch: refetchSchedules } = useQuery({
    queryKey: ['staff-schedules', format(startDate, 'yyyy-MM-dd'), format(endDate, 'yyyy-MM-dd')],
    queryFn: async () => {
      console.log('Fetching schedules for date range:', format(startDate, 'yyyy-MM-dd'), 'to', format(endDate, 'yyyy-MM-dd'));
      
      // First fetch schedules
      const { data: schedulesData, error: schedulesError } = await supabase
        .from('staff_schedules')
        .select('id, staff_id, date, start_date, day_of_week, start_time, end_time, class_id')
        .gte('date', format(startDate, 'yyyy-MM-dd'))
        .lte('date', format(endDate, 'yyyy-MM-dd'));
        
      if (schedulesError) {
        console.error('Error fetching schedules:', schedulesError);
        throw schedulesError;
      }
      
      // Then fetch classes separately if we have schedules with class_ids
      const classIds = schedulesData
        ?.filter(schedule => schedule.class_id)
        .map(schedule => schedule.class_id) || [];
      
      let classesData: any[] = [];
      if (classIds.length > 0) {
        const { data: classes, error: classesError } = await supabase
          .from('classes')
          .select('id, name')
          .in('id', classIds);
          
        if (classesError) {
          console.error('Error fetching classes:', classesError);
        } else {
          classesData = classes || [];
        }
      }
      
      // Combine the data
      const transformedData = schedulesData?.map(schedule => ({
        ...schedule,
        class_name: schedule.class_id 
          ? classesData.find(cls => cls.id === schedule.class_id)?.name || null
          : null
      })) || [];
      
      console.log('Schedules fetched successfully:', transformedData);
      return transformedData as Schedule[];
    },
  });
  
  // Function to check if a staff member is scheduled on a particular day
  const getSchedulesForStaffOnDay = (staffId: string, day: Date) => {
    if (!schedules) return [];
    
    return schedules.filter(schedule => 
      schedule.staff_id === staffId && 
      isSameDay(new Date(schedule.date), day)
    );
  };
  
  // Function to navigate to the previous week
  const previousWeek = () => {
    setCurrentDate(prevDate => addDays(prevDate, -7));
  };
  
  // Function to navigate to the next week
  const nextWeek = () => {
    setCurrentDate(prevDate => addDays(prevDate, 7));
  };

  // Function to handle editing schedule
  const handleEditSchedule = (schedule: Schedule) => {
    setEditingSchedule(schedule);
  };

  // Function to add a new schedule
  const handleAddSchedule = (staffId: string, day: Date) => {
    const dayOfWeek = day.getDay();
    const newSchedule: Schedule = {
      id: '',
      staff_id: staffId,
      date: format(day, 'yyyy-MM-dd'),
      start_date: format(day, 'yyyy-MM-dd'),
      day_of_week: dayOfWeek,
      start_time: '09:00:00',
      end_time: '10:00:00'
    };
    setEditingSchedule(newSchedule);
  };

  // Function to close schedule editor
  const handleCloseEditor = () => {
    setEditingSchedule(null);
  };

  // Function to save schedule changes
  const handleSaveSchedule = async (schedule: Schedule) => {
    try {
      if (schedule.id) {
        // Update existing schedule
        const { error } = await supabase
          .from('staff_schedules')
          .update({
            day_of_week: schedule.day_of_week,
            start_time: schedule.start_time,
            end_time: schedule.end_time,
            start_date: schedule.start_date
          })
          .eq('id', schedule.id);
          
        if (error) throw error;
        
        toast({
          title: "Schedule updated",
          description: "Staff schedule has been updated successfully."
        });
      } else {
        // Insert new schedule
        const { error } = await supabase
          .from('staff_schedules')
          .insert({
            staff_id: schedule.staff_id,
            date: schedule.date,
            start_date: schedule.start_date,
            day_of_week: schedule.day_of_week,
            start_time: schedule.start_time,
            end_time: schedule.end_time
          });
          
        if (error) throw error;
        
        toast({
          title: "Schedule created",
          description: "New staff schedule has been created."
        });
      }
      
      // Refetch the schedules
      refetchSchedules();
      setEditingSchedule(null);
    } catch (error) {
      console.error('Error saving schedule:', error);
      toast({
        title: "Error",
        description: "Failed to save staff schedule.",
        variant: "destructive"
      });
    }
  };

  // Handle schedule form completion
  const handleScheduleCreated = () => {
    console.log('Schedule created, triggering refresh...');
    setShowScheduleForm(false);
    refetchSchedules();
  };
  
  // If data is loading, show skeletons
  if (staffLoading || schedulesLoading) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between mb-6">
          <Skeleton className="h-10 w-32" />
          <div className="flex gap-2">
            <Skeleton className="h-10 w-10" />
            <Skeleton className="h-10 w-10" />
          </div>
        </div>
        
        <div className="grid grid-cols-8 gap-2">
          <Skeleton className="h-10 col-span-1" />
          {Array(7).fill(0).map((_, i) => (
            <Skeleton key={i} className="h-10 col-span-1" />
          ))}
        </div>
        
        {Array(5).fill(0).map((_, i) => (
          <div key={i} className="grid grid-cols-8 gap-2">
            <Skeleton className="h-16 col-span-1" />
            {Array(7).fill(0).map((_, j) => (
              <Skeleton key={j} className="h-16 col-span-1" />
            ))}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {editingSchedule && (
        <StaffScheduleEditor
          schedule={editingSchedule}
          onSave={handleSaveSchedule}
          onCancel={handleCloseEditor}
          staffName={staff?.find(s => s.id === editingSchedule.staff_id)?.first_name + ' ' + 
                      staff?.find(s => s.id === editingSchedule.staff_id)?.last_name}
          date={new Date(editingSchedule.date)}
        />
      )}
      
      <div className="flex flex-col sm:flex-row justify-between gap-4 mb-6">
        <div className="flex items-center gap-2">
          <Label>
            <Calendar className="h-5 w-5 mr-2 inline-block" />
            Week of {format(startDate, 'MMM d')} - {format(endDate, 'MMM d, yyyy')}
          </Label>
        </div>
        
        <div className="flex gap-2">
          <Dialog open={showScheduleForm} onOpenChange={setShowScheduleForm}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Add Recurring Schedule
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Create Staff Schedule</DialogTitle>
              </DialogHeader>
              <StaffScheduleForm onScheduleCreated={handleScheduleCreated} />
            </DialogContent>
          </Dialog>
          
          <Button variant="outline" size="icon" onClick={previousWeek}>
            &lt;
          </Button>
          <Button variant="outline" size="icon" onClick={nextWeek}>
            &gt;
          </Button>
        </div>
      </div>
      
      {/* Schedule grid */}
      <div className="overflow-x-auto">
        <div className="min-w-[900px]">
          {/* Header row with days */}
          <div className="grid grid-cols-8 gap-2 mb-2">
            <div className="col-span-1 p-2 font-medium text-center">Staff</div>
            {days.map((day) => (
              <div 
                key={day.toString()} 
                className="col-span-1 p-2 font-medium text-center"
              >
                {format(day, 'EEE')}<br />
                {format(day, 'MMM d')}
              </div>
            ))}
          </div>
          
          {/* Staff rows */}
          {staff && staff.length > 0 ? (
            staff.map(member => (
              <div key={member.id} className="grid grid-cols-8 gap-2 mb-2">
                <div className="col-span-1 p-2 bg-muted rounded flex flex-col justify-center">
                  <div className="font-medium">{member.first_name} {member.last_name}</div>
                </div>
                
                {days.map(day => {
                  const daySchedules = getSchedulesForStaffOnDay(member.id, day);
                  return (
                    <div 
                      key={day.toString()} 
                      className="col-span-1 p-2 border rounded flex flex-col justify-center items-center min-h-[80px] relative hover:bg-accent/10 cursor-pointer"
                      onClick={() => daySchedules.length === 0 ? handleAddSchedule(member.id, day) : null}
                    >
                      {daySchedules.length > 0 ? (
                        <div className="space-y-1 w-full">
                          {daySchedules.map((schedule) => (
                            <div key={schedule.id} className="relative">
                              <Badge className="mb-1 text-xs">
                                {formatTimeTo12Hour(schedule.start_time)} - {formatTimeTo12Hour(schedule.end_time)}
                              </Badge>
                              {schedule.class_name && (
                                <div className="text-xs text-center text-muted-foreground truncate">
                                  {schedule.class_name}
                                </div>
                              )}
                              {!schedule.class_name && schedule.class_id === null && (
                                <div className="text-xs text-center text-muted-foreground">
                                  General
                                </div>
                              )}
                              <button 
                                className="absolute top-0 right-0 p-1 rounded-full bg-background hover:bg-accent"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleEditSchedule(schedule);
                                }}
                              >
                                <Pencil className="h-3 w-3 text-muted-foreground" />
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground flex items-center gap-1 cursor-pointer">
                          <Clock className="h-3 w-3" /> Add Schedule
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            ))
          ) : (
            <Card>
              <CardContent className="p-8 text-center">
                <p>No staff members found. Add staff to create schedules.</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
