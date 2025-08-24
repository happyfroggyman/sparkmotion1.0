
import { useState } from 'react';
import { addDays, eachDayOfInterval, format, isSameDay, startOfWeek, endOfWeek } from 'date-fns';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Label } from '@/components/ui/label';
import { Calendar, Clock, Pencil, Plus, Trash2 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/contexts/AuthContext';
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
  const { profile } = useAuth();
  
  const startDate = startOfWeek(currentDate, { weekStartsOn: 1 }); // Monday
  const endDate = addDays(startDate, 27); // 4 weeks coverage
  
  // Get the days of the current week
  const days = eachDayOfInterval({ start: startDate, end: addDays(startDate, 6) });
  
  // Staff query - Fetch from users table with role='staff' and matching gym_id
  const { data: staff, isLoading: staffLoading, error: staffError } = useQuery({
    queryKey: ['staff-members', profile?.gym_id],
    queryFn: async (): Promise<Staff[]> => {
      console.log("=== STAFF FETCH DEBUG START ===");
      console.log("Profile object:", profile);
      console.log("Profile gym_id:", profile?.gym_id);
      console.log("Profile role:", profile?.role);
      
      if (!profile?.gym_id) {
        console.error("ERROR: Gym ID not found in profile");
        throw new Error('Gym ID not found in profile');
      }

      // Test authentication context
      const { data: authTest, error: authError } = await supabase.auth.getSession();
      console.log("Current auth session:", authTest?.session?.user?.id);
      console.log("Auth session metadata:", authTest?.session?.user?.user_metadata);
      console.log("JWT gym_id:", authTest?.session?.user?.user_metadata?.gym_id);
      console.log("JWT role:", authTest?.session?.user?.user_metadata?.role);
      
      console.log("Fetching staff for scheduling from users table with gym_id:", profile.gym_id);
      
      // Test with a simpler query first to debug RLS
      console.log("Testing basic auth query...");
      const { data: authCheck, error: authCheckError } = await supabase.auth.getUser();
      console.log("Auth check result:", authCheck, authCheckError);
      
      // Direct staff query with comprehensive debugging
      console.log("About to execute staff query with params:", {
        role: 'staff',
        gym_id: profile.gym_id,
        profile_role: profile.role,
        session_user: authTest?.session?.user?.id
      });
      
      // Test if we can query users at all first
      console.log("Testing basic user access...");
      const { data: selfData, error: selfError } = await supabase
        .from('users')
        .select('id, first_name, last_name, role, gym_id')
        .eq('id', authTest?.session?.user?.id);
      console.log("Self query result:", { selfData, selfError });
      
      console.log('Executing staff query with exact parameters:', { 
        table: 'users',
        filters: { role: 'staff', gym_id: profile.gym_id },
        select: 'id, first_name, last_name, email, role, gym_id'
      });
      
      const { data, error, status, count } = await supabase
        .from('users')
        .select('id, first_name, last_name, email, role, gym_id', { count: 'exact' })
        .eq('role', 'staff')
        .eq('gym_id', profile.gym_id)
        .order('last_name');
        
      console.log("=== STAFF QUERY FULL RESPONSE ===");
      console.log("Staff query result data:", data);
      console.log("Staff query error:", error);
      console.log("Staff query status:", status);
      console.log("Staff query count:", count);
      console.log("Raw response object:", { data, error, status, count });
      console.log("===================================");
      
      if (error) {
        console.error('Staff Query Error Details:', {
          code: error.code,
          message: error.message,
          details: error.details,
          hint: error.hint
        });
      }
      
      if (data) {
        console.log('Staff Data Details:', data.map(user => ({
          id: user.id,
          name: `${user.first_name} ${user.last_name}`,
          role: user.role,
          gym_id: user.gym_id
        })));
      }
      
      // Test a simpler query to see if RLS is blocking
      console.log("Testing broader gym query for debugging...");
      const { data: testData, error: testError } = await supabase
        .from('users')
        .select('id, first_name, last_name, role, gym_id', { count: 'exact' })
        .eq('gym_id', profile.gym_id);
      console.log("Test query (all users in gym):", { testData, testError, count: testData?.length });
      
      // Test without gym_id filter
      console.log("Testing query without gym_id filter...");
      const { data: noFilterData, error: noFilterError } = await supabase
        .from('users')
        .select('id, first_name, last_name, role, gym_id')
        .eq('role', 'staff');
      console.log("No filter query (all staff):", { noFilterData, noFilterError, count: noFilterData?.length });
      
      if (error) {
        console.error('Error fetching staff for scheduling:', {
          error,
          status,
          code: error.code,
          message: error.message,
          details: error.details
        });
        
        if (status === 406) {
          console.warn('406 Not Acceptable: Possible RLS policy issue or content negotiation problem');
        }
        
        toast({
          title: "Database Error",
          description: `Failed to fetch staff (${status}): ${error.message}`,
          variant: "destructive"
        });
        throw error;
      }
      
      console.log("Final staff data count:", data?.length || 0);
      console.log("Staff members found:", data?.map(s => `${s.first_name} ${s.last_name} (${s.email})`));
      console.log("=== STAFF FETCH DEBUG END ===");
      
      if (!data || data.length === 0) {
        console.warn("No staff members returned from database");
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
      
      console.log("Final staff data for component:", staffData);
      return staffData;
    },
    enabled: !!profile?.gym_id,
    retry: (failureCount, error: any) => {
      console.log(`Staff query retry ${failureCount}:`, error);
      // Don't retry on 406 errors as they're usually permission issues
      if (error?.status === 406) return false;
      return failureCount < 2; // Retry up to 2 times
    },
  });
  
  // Schedules query with instructor information - Extended date range to capture 4 weeks of schedules
  const { data: schedules, isLoading: schedulesLoading, refetch: refetchSchedules } = useQuery({
    queryKey: ['staff-schedules-with-instructors', format(startDate, 'yyyy-MM-dd'), format(endDate, 'yyyy-MM-dd')],
    queryFn: async (): Promise<ScheduleWithInstructor[]> => {
      console.log('Fetching schedules with instructor info for date range:', format(startDate, 'yyyy-MM-dd'), 'to', format(endDate, 'yyyy-MM-dd'));
      
      // Fetch all schedules that could potentially be in this 4-week period
      const { data: schedulesData, error: schedulesError } = await supabase
        .from('staff_schedules')
        .select('*')
        .gte('date', format(startDate, 'yyyy-MM-dd'))
        .lte('date', format(endDate, 'yyyy-MM-dd'));
        
      if (schedulesError) {
        console.error('Error fetching schedules:', schedulesError);
        throw schedulesError;
      }
      
      console.log('Schedules fetched successfully:', schedulesData);
      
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
                console.error('Error fetching class data for schedule', schedule.id, ':', classError);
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
              console.error('Error fetching instructor for schedule', schedule.id, ':', error);
            }
          }
          
          return {
            ...schedule,
            class_name: undefined,
            instructor_name: undefined
          } as ScheduleWithInstructor;
        })
      );
      
      // Add debug logging for day_of_week values
      schedulesWithInstructors?.forEach(schedule => {
        console.log(`Schedule ${schedule.id}: day_of_week=${schedule.day_of_week}, date=${schedule.date}, instructor=${schedule.instructor_name || 'None'}`);
      });
      
      return schedulesWithInstructors as ScheduleWithInstructor[];
    },
  });
  
  // Function to check if a staff member is scheduled on a particular day
  const getScheduleForStaffOnDay = (staffId: string, day: Date): ScheduleWithInstructor | null => {
    if (!schedules) return null;
    
    // Get the day of week for the calendar day (0 = Sunday, 1 = Monday, etc.)
    const dayOfWeek = day.getDay();
    
    return schedules.find(schedule => 
      schedule.staff_id === staffId && 
      schedule.day_of_week === dayOfWeek
    ) || null;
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
      gym_id: profile?.gym_id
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
            gym_id: profile?.gym_id,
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
        console.log('Deleting all recurring instances for:', scheduleToDelete);
        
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
        
        console.log('All recurring instances deleted successfully');
        toast({
          title: "Schedules deleted",
          description: "All recurring schedule instances have been deleted successfully."
        });
      } else {
        console.log('Deleting single instance:', scheduleToDelete.id);
        
        const { error } = await supabase
          .from('staff_schedules')
          .delete()
          .eq('id', scheduleToDelete.id);
          
        if (error) throw error;
        
        console.log('Single instance deleted successfully');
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
    console.log('Schedule created, triggering refresh...');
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
                  const schedule = getScheduleForStaffOnDay(member.id, day);
                  return (
                    <div 
                      key={day.toString()} 
                      className="col-span-1 p-2 border rounded flex flex-col justify-center items-center min-h-[80px] relative hover:bg-accent/10 cursor-pointer"
                      onClick={() => schedule ? handleEditSchedule(schedule) : handleAddSchedule(member.id, day)}
                    >
                      {schedule ? (
                        <>
                          <Badge className="mb-1">
                            {formatTimeTo12Hour(schedule.start_time)} - {formatTimeTo12Hour(schedule.end_time)}
                          </Badge>
                          <div className="absolute top-1 right-1 flex gap-1">
                            <button 
                              className="p-1 rounded-full bg-background hover:bg-accent"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleEditSchedule(schedule);
                              }}
                            >
                              <Pencil className="h-3 w-3 text-muted-foreground" />
                            </button>
                            <button 
                              className="p-1 rounded-full bg-background hover:bg-accent"
                              onClick={(e) => {
                                e.stopPropagation();
                                setScheduleToDelete(schedule);
                              }}
                            >
                              <Trash2 className="h-3 w-3 text-destructive" />
                            </button>
                          </div>
                        </>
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
                  <div className="text-xs text-muted-foreground space-y-1 border-t pt-3">
                    <p><strong>Debug Information:</strong></p>
                    <p>Profile loaded: {profile ? '✅ Yes' : '❌ No'}</p>
                    <p>Gym ID: {profile?.gym_id || '❌ Not found'}</p>
                    <p>Staff loading: {staffLoading ? '⏳ Yes' : '✅ No'}</p>
                    <p>Staff count: {staff?.length || 0}</p>
                    <p>Has staff error: {staffError ? '❌ Yes' : '✅ No'}</p>
                  </div>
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
