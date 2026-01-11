
import { useState } from 'react';
import { addDays, eachDayOfInterval, format, isSameDay, startOfWeek, endOfWeek } from 'date-fns';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Label } from '@/components/ui/label';
import { Calendar, Clock, Pencil, Plus, Trash2 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useOutletContext } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { UserRole } from '@/types/supabase';
import { StaffScheduleEditor } from './StaffScheduleEditor';
import { StaffScheduleForm } from './StaffScheduleForm';
import { SubstituteRequestsManager } from './SubstituteRequestsManager';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { formatTimeTo12Hour } from '@/lib/utils';

interface Staff {
  id: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  email: string;
}

// Define interface based on actual database schema
interface Schedule {
  id: string;
  staff_id: string;
  date: string;
  start_date: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  class_id?: string;
  gym_id?: string;
}

// Extended schedule interface with instructor information
interface ScheduleWithInstructor extends Schedule {
  instructor_name?: string;
  class_name?: string;
}

const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function StaffScheduling() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [editingSchedule, setEditingSchedule] = useState<Schedule | null>(null);
  const [showScheduleForm, setShowScheduleForm] = useState(false);
  const [scheduleToDelete, setScheduleToDelete] = useState<Schedule | null>(null);
  const [deleteAll, setDeleteAll] = useState(false);
  const { toast } = useToast();
  const context = useOutletContext<{ gymId?: string }>();
  const gymId = context?.gymId;
  
  const startDate = startOfWeek(currentDate, { weekStartsOn: 1 }); // Monday
  const endDate = addDays(startDate, 27); // 4 weeks coverage
  
  // Get the days of the current week
  const days = eachDayOfInterval({ start: startDate, end: addDays(startDate, 6) });
  
  // Staff query - Fetch from users table with role='staff' and matching gym_id
  const { data: staff, isLoading: staffLoading, error: staffError } = useQuery({
    queryKey: ['staff-members', gymId],
    queryFn: async (): Promise<Staff[]> => {
      if (!gymId) {
        throw new Error('Gym ID not found');
      }

      const { data, error } = await supabase
        .from('users')
        .select('id, first_name, last_name, email, role, gym_id')
        .eq('role', 'staff')
        .eq('gym_id', gymId)
        .order('last_name');
      
      if (error) {
        toast({
          title: "Database Error",
          description: `Failed to fetch staff: ${error.message}`,
          variant: "destructive"
        });
        throw error;
      }
      
      if (!data || data.length === 0) {
        return [];
      }
      
      // Return data in the correct Staff interface format
      const staffData = data.map(user => ({
        id: user.id,
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email || '',
        role: user.role as UserRole
      }));
      
      return staffData;
    },
    enabled: !!gymId,
    retry: (failureCount, error: any) => {
      return failureCount < 2; // Retry up to 2 times
    },
  });
  
  // Schedules query with instructor information - Extended date range to capture 4 weeks of schedules
  const { data: schedules, isLoading: schedulesLoading, refetch: refetchSchedules } = useQuery({
    queryKey: ['staff-schedules-with-instructors', format(startDate, 'yyyy-MM-dd'), format(endDate, 'yyyy-MM-dd')],
    queryFn: async (): Promise<ScheduleWithInstructor[]> => {
      // Fetch all schedules that could potentially be in this 4-week period
      const { data: schedulesData, error: schedulesError } = await supabase
        .from('staff_schedules')
        .select('*')
        .gte('date', format(startDate, 'yyyy-MM-dd'))
        .lte('date', format(endDate, 'yyyy-MM-dd'));
        
      if (schedulesError) {
        throw schedulesError;
      }
      
      // For each schedule with a class_id, fetch class and instructor information
      const schedulesWithInstructors = await Promise.all(
        (schedulesData || []).map(async (schedule) => {
          if (schedule.class_id) {
            try {
              // Fetch class information
              const { data: classData, error: classError } = await supabase
                .from('classes')
                .select('id, name, instructor')
                .eq('id', schedule.class_id)
                .maybeSingle();
              
              if (classError) {
                return {
                  ...schedule,
                  class_name: undefined,
                  instructor_name: undefined
                } as ScheduleWithInstructor;
              }
              
              if (classData) {
                let instructorName = undefined;
                
                // If class has an instructor, fetch the instructor's name
                if (classData.instructor) {
                  const { data: instructorData, error: instructorError } = await supabase
                    .from('users')
                    .select('first_name, last_name')
                    .eq('id', classData.instructor)
                    .maybeSingle();
                  
                  if (!instructorError && instructorData) {
                    instructorName = `${instructorData.first_name} ${instructorData.last_name}`.trim();
                  }
                }
                
                return {
                  ...schedule,
                  class_name: classData.name,
                  instructor_name: instructorName
                } as ScheduleWithInstructor;
              }
            } catch (error) {
              // Silently handle error and continue
            }
          }
          
          return {
            ...schedule,
            class_name: undefined,
            instructor_name: undefined
          } as ScheduleWithInstructor;
        })
      );
      
      
      return schedulesWithInstructors as ScheduleWithInstructor[];
    },
  });
  
  // Function to get all schedules for a staff member on a particular day (supports multiple shifts)
  const getSchedulesForStaffOnDay = (staffId: string, day: Date): ScheduleWithInstructor[] => {
    if (!schedules) return [];
    
    // Get the day of week for the calendar day (0 = Sunday, 1 = Monday, etc.)
    const dayOfWeek = day.getDay();
    const dateStr = format(day, 'yyyy-MM-dd');
    
    // Filter schedules for this staff member on this specific date
    return schedules.filter(schedule => 
      schedule.staff_id === staffId && 
      schedule.day_of_week === dayOfWeek &&
      schedule.date === dateStr
    ).sort((a, b) => a.start_time.localeCompare(b.start_time));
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
      end_time: '10:00:00',
      class_id: undefined,
      gym_id: gymId
    };
    setEditingSchedule(newSchedule);
  };

  // Function to close schedule editor and refresh data
  const handleCloseEditor = () => {
    setEditingSchedule(null);
    // Refetch schedules when editor closes (in case of deletion)
    refetchSchedules();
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
            start_date: schedule.start_date,
            class_id: schedule.class_id || null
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
            end_time: schedule.end_time,
            gym_id: gymId,
            class_id: schedule.class_id || null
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

  // Simplified deletion function to avoid type recursion and schema mismatch
  const handleDeleteSchedule = async () => {
    if (!scheduleToDelete) return;

    try {
      if (deleteAll) {
        // Set date range based on the schedule's start_date
        const firstDate = new Date(scheduleToDelete.start_date);
        const lastDate = new Date(firstDate);
        lastDate.setDate(firstDate.getDate() + 27); // 4 weeks range

        // Use a simple approach to avoid type recursion
        const { error } = await supabase
          .from('staff_schedules')
          .delete()
          .eq('staff_id', scheduleToDelete.staff_id)
          .eq('day_of_week', scheduleToDelete.day_of_week)
          .eq('start_time', scheduleToDelete.start_time)
          .eq('end_time', scheduleToDelete.end_time)
          .gte('start_date', scheduleToDelete.start_date)
          .lte('start_date', lastDate.toISOString().split('T')[0]);

        if (error) throw error;
        
        toast({
          title: "Schedules deleted",
          description: "All recurring schedule instances have been deleted successfully."
        });
      } else {
        const { error } = await supabase
          .from('staff_schedules')
          .delete()
          .eq('id', scheduleToDelete.id);
          
        if (error) throw error;
        
        toast({
          title: "Schedule deleted",
          description: "Schedule has been deleted successfully."
        });
      }
      
      // Refetch schedules and close dialog
      refetchSchedules();
      setScheduleToDelete(null);
      setDeleteAll(false);
    } catch (error) {
      console.error('Error deleting schedule:', error);
      toast({
        title: "Error",
        description: "Failed to delete schedule.",
        variant: "destructive"
      });
    }
  };

  // Handle schedule form completion
  const handleScheduleCreated = () => {
    setShowScheduleForm(false);
    refetchSchedules();
  };
  
  // If data is loading, show skeletons
  if (schedulesLoading) {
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
    <div className="space-y-6">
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
            Week of {format(startDate, 'MMM d')} - {format(addDays(startDate, 6), 'MMM d, yyyy')}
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
                      className="col-span-1 p-2 border rounded flex flex-col justify-start items-center min-h-[80px] relative hover:bg-accent/10 gap-1 overflow-y-auto max-h-[120px]"
                    >
                      {daySchedules.length > 0 ? (
                        <>
                          {daySchedules.map((schedule) => (
                            <div
                              key={schedule.id}
                              className="w-full flex items-center justify-between gap-1 group"
                            >
                              <Badge 
                                className="cursor-pointer text-xs flex-1 justify-center"
                                onClick={() => handleEditSchedule(schedule)}
                              >
                                {formatTimeTo12Hour(schedule.start_time)} - {formatTimeTo12Hour(schedule.end_time)}
                              </Badge>
                              <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button 
                                  className="p-0.5 rounded-full bg-background hover:bg-accent"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleEditSchedule(schedule);
                                  }}
                                >
                                  <Pencil className="h-3 w-3 text-muted-foreground" />
                                </button>
                                <button 
                                  className="p-0.5 rounded-full bg-background hover:bg-accent"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setScheduleToDelete(schedule);
                                  }}
                                >
                                  <Trash2 className="h-3 w-3 text-destructive" />
                                </button>
                              </div>
                            </div>
                          ))}
                          {/* Add another schedule button */}
                          <button
                            className="w-full text-xs text-muted-foreground flex items-center justify-center gap-1 py-1 hover:bg-accent/20 rounded"
                            onClick={() => handleAddSchedule(member.id, day)}
                          >
                            <Plus className="h-3 w-3" /> Add
                          </button>
                        </>
                      ) : (
                        <button 
                          className="text-xs text-muted-foreground flex items-center gap-1 cursor-pointer hover:text-foreground"
                          onClick={() => handleAddSchedule(member.id, day)}
                        >
                          <Clock className="h-3 w-3" /> Add Schedule
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            ))
          ) : staffLoading ? (
            // Show skeleton loaders while loading
            Array(3).fill(0).map((_, i) => (
              <div key={i} className="grid grid-cols-8 gap-2 mb-2">
                <Skeleton className="h-12 col-span-1" />
                {Array(7).fill(0).map((_, j) => (
                  <Skeleton key={j} className="h-12 col-span-1" />
                ))}
              </div>
            ))
          ) : (
            <Card>
              <CardContent className="p-8 text-center">
                  <div className="space-y-3">
                    <p className="text-lg font-medium">No staff members found. Add staff to create schedules.</p>
                    {staffError && (
                      <div className="text-sm text-destructive space-y-1">
                        <p><strong>Error:</strong> {staffError.message}</p>
                        <p><strong>Code:</strong> {(staffError as any)?.code || 'Unknown'}</p>
                        <p><strong>Status:</strong> {(staffError as any)?.status || 'Unknown'}</p>
                      </div>
                    )}
                  </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Substitute Requests Section - Moved below the schedule table */}
      <SubstituteRequestsManager />

      {/* Enhanced Delete Confirmation Dialog */}
      <AlertDialog open={!!scheduleToDelete} onOpenChange={() => {
        setScheduleToDelete(null);
        setDeleteAll(false);
      }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Schedule</AlertDialogTitle>
            <AlertDialogDescription className="space-y-3">
              <p>
                Are you sure you want to delete this schedule for {' '}
                {scheduleToDelete && staff?.find(s => s.id === scheduleToDelete.staff_id)?.first_name} {' '}
                {scheduleToDelete && staff?.find(s => s.id === scheduleToDelete.staff_id)?.last_name} on{' '}
                {scheduleToDelete && daysOfWeek[scheduleToDelete.day_of_week]}?
              </p>
              
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="delete-all"
                  checked={deleteAll}
                  onCheckedChange={(checked) => setDeleteAll(!!checked)}
                />
                <label htmlFor="delete-all" className="text-sm">
                  Delete all recurring instances (all weeks for this schedule: {' '}
                  {scheduleToDelete && daysOfWeek[scheduleToDelete.day_of_week]} {' '}
                  {scheduleToDelete && formatTimeTo12Hour(scheduleToDelete.start_time)} - {' '}
                  {scheduleToDelete && formatTimeTo12Hour(scheduleToDelete.end_time)})
                </label>
              </div>
              
              {deleteAll && (
                <p className="text-sm text-muted-foreground">
                  This will delete all schedules that match the staff member, day of week, and time 
                  within a 4-week range starting from {scheduleToDelete?.start_date}.
                </p>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => {
              setScheduleToDelete(null);
              setDeleteAll(false);
            }}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteSchedule} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {deleteAll ? 'Delete All Instances' : 'Delete Single Instance'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
