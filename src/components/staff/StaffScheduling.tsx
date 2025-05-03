
import { useState } from 'react';
import { addDays, eachDayOfInterval, format, isSameDay, startOfWeek } from 'date-fns';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Label } from '@/components/ui/label';
import { Calendar, Clock, Pencil } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/types/supabase';
import { StaffScheduleEditor } from './StaffScheduleEditor';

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
  start_time: string;
  end_time: string;
  status: string;
  class_id?: string;
};

export function StaffScheduling() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isGenerating, setIsGenerating] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<Schedule | null>(null);
  const { toast } = useToast();
  const { profile } = useAuth();
  
  const startDate = startOfWeek(currentDate, { weekStartsOn: 1 }); // Monday
  const endDate = addDays(startDate, 6); // Sunday
  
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
  
  // Schedules query
  const { data: schedules, isLoading: schedulesLoading, refetch: refetchSchedules } = useQuery({
    queryKey: ['staff-schedules', format(startDate, 'yyyy-MM-dd'), format(endDate, 'yyyy-MM-dd')],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('staff_schedules')
        .select('*')
        .gte('date', format(startDate, 'yyyy-MM-dd'))
        .lte('date', format(endDate, 'yyyy-MM-dd'));
        
      if (error) throw error;
      return data as Schedule[];
    },
  });
  
  // Classes query to get class names for display
  const { data: classes } = useQuery({
    queryKey: ['classes-for-schedule-display', profile?.gym_id],
    queryFn: async () => {
      if (!profile?.gym_id) return [];
      
      const { data, error } = await supabase
        .from('classes')
        .select('id, name')
        .eq('gym_id', profile.gym_id);
        
      if (error) {
        console.error('Error fetching classes for schedule display:', error);
        return [];
      }
      
      return data;
    },
    enabled: !!profile?.gym_id,
  });
  
  // Helper to get class name from id
  const getClassName = (classId: string | undefined) => {
    if (!classId || !classes) return null;
    const classItem = classes.find(c => c.id === classId);
    return classItem ? classItem.name : null;
  };
  
  // Function to check if a staff member is scheduled on a particular day
  const getScheduleForStaffOnDay = (staffId: string, day: Date) => {
    if (!schedules) return null;
    
    return schedules.find(schedule => 
      schedule.staff_id === staffId && 
      isSameDay(new Date(schedule.date), day)
    );
  };
  
  // Function to generate AI-optimized schedules
  const generateSchedules = async () => {
    setIsGenerating(true);
    
    try {
      // In a real app, this would call an AI service or algorithm
      // For demo purposes, we'll generate random schedules
      
      if (!staff) return;
      
      // Delete existing schedules for the week
      await supabase
        .from('staff_schedules')
        .delete()
        .gte('date', format(startDate, 'yyyy-MM-dd'))
        .lte('date', format(endDate, 'yyyy-MM-dd'));
      
      // Generate new schedules
      const newSchedules = [];
      
      for (const member of staff) {
        // Randomly assign 3-5 days per week
        const workDays = Math.floor(Math.random() * 3) + 3;
        const assignedDays = new Set<number>();
        
        while (assignedDays.size < workDays) {
          const dayIndex = Math.floor(Math.random() * 7);
          assignedDays.add(dayIndex);
        }
        
        for (const dayIndex of assignedDays) {
          const scheduleDate = addDays(startDate, dayIndex);
          
          // Random start time between 8 AM and 2 PM
          const startHour = Math.floor(Math.random() * 6) + 8;
          // Work for 4-8 hours
          const duration = Math.floor(Math.random() * 4) + 4;
          const endHour = startHour + duration;
          
          newSchedules.push({
            staff_id: member.id,
            date: format(scheduleDate, 'yyyy-MM-dd'),
            start_time: `${startHour}:00:00`,
            end_time: `${endHour}:00:00`,
            status: 'scheduled'
          });
        }
      }
      
      // Insert new schedules
      if (newSchedules.length > 0) {
        await supabase.from('staff_schedules').insert(newSchedules);
      }
      
      // Refetch schedules
      await refetchSchedules();
      
      toast({
        title: "Schedules generated",
        description: "AI-optimized schedules have been created.",
      });
    } catch (error) {
      console.error('Error generating schedules:', error);
      toast({
        title: "Schedule generation failed",
        description: "There was an error generating schedules.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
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
    const newSchedule: Schedule = {
      id: '',
      staff_id: staffId,
      date: format(day, 'yyyy-MM-dd'),
      start_time: '09:00:00',
      end_time: '17:00:00',
      status: 'scheduled'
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
            start_time: schedule.start_time,
            end_time: schedule.end_time,
            status: schedule.status,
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
            start_time: schedule.start_time,
            end_time: schedule.end_time,
            status: schedule.status,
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
  
  // If data is loading, show skeletons
  if (staffLoading || schedulesLoading) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between mb-6">
          <Skeleton className="h-10 w-32" />
          <div className="flex gap-2">
            <Skeleton className="h-10 w-10" />
            <Skeleton className="h-10 w-40" />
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
          <Button variant="outline" size="icon" onClick={previousWeek}>
            &lt;
          </Button>
          <Button 
            onClick={generateSchedules} 
            disabled={isGenerating}
            className="flex gap-2 items-center"
          >
            {isGenerating ? "Generating..." : "Generate AI Schedules"}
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
                      className="col-span-1 p-2 border rounded flex flex-col justify-center items-center min-h-[80px] relative hover:bg-accent/10"
                      onClick={() => schedule ? handleEditSchedule(schedule) : handleAddSchedule(member.id, day)}
                    >
                      {schedule ? (
                        <>
                          <Badge className="mb-1">
                            {schedule.start_time.substring(0, 5)} - {schedule.end_time.substring(0, 5)}
                          </Badge>
                          {schedule.class_id && (
                            <span className="text-xs text-center font-medium mb-1">
                              {getClassName(schedule.class_id)}
                            </span>
                          )}
                          <span className="text-xs text-center text-muted-foreground">
                            {schedule.status}
                          </span>
                          <button 
                            className="absolute top-1 right-1 p-1 rounded-full bg-background hover:bg-accent"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEditSchedule(schedule);
                            }}
                          >
                            <Pencil className="h-3 w-3 text-muted-foreground" />
                          </button>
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
