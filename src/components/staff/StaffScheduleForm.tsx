
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';

const scheduleFormSchema = z.object({
  staff_id: z.string().min(1, 'Please select a staff member'),
  day_of_week: z.number().min(0).max(6, 'Please select a day of week'),
  start_time: z.string().min(1, 'Please enter start time'),
  end_time: z.string().min(1, 'Please enter end time'),
  weeks: z.number().min(1).max(52).default(4),
  class_ids: z.array(z.string()).optional()
}).refine((data) => {
  if (data.start_time && data.end_time) {
    const start = new Date(`1970-01-01T${data.start_time}:00`);
    const end = new Date(`1970-01-01T${data.end_time}:00`);
    return end > start;
  }
  return true;
}, {
  message: "End time must be after start time",
  path: ["end_time"]
});

type ScheduleFormValues = z.infer<typeof scheduleFormSchema>;

const daysOfWeek = [
  { value: 0, label: 'Sunday' },
  { value: 1, label: 'Monday' },
  { value: 2, label: 'Tuesday' },
  { value: 3, label: 'Wednesday' },
  { value: 4, label: 'Thursday' },
  { value: 5, label: 'Friday' },
  { value: 6, label: 'Saturday' },
];

export function StaffScheduleForm({ onScheduleCreated }: { onScheduleCreated?: () => void }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);
  const { toast } = useToast();
  const { profile } = useAuth();

  const form = useForm<ScheduleFormValues>({
    resolver: zodResolver(scheduleFormSchema),
    defaultValues: {
      staff_id: '',
      day_of_week: 1,
      start_time: '09:00',
      end_time: '10:00',
      weeks: 4,
      class_ids: []
    }
  });

  // Fetch staff members for the gym
  const { data: staff, isLoading: staffLoading } = useQuery({
    queryKey: ['staff-members', profile?.gym_id],
    queryFn: async () => {
      if (!profile?.gym_id) {
        throw new Error('Gym ID not found');
      }

      console.log('Fetching staff members for gym_id:', profile.gym_id);

      const { data, error } = await supabase
        .from('users')
        .select('id, first_name, last_name, email, role')
        .eq('role', 'staff')
        .eq('gym_id', profile.gym_id)
        .order('last_name');
        
      if (error) {
        console.error('Error fetching staff:', error);
        throw error;
      }
      
      console.log('Staff members fetched:', data);
      return data;
    },
    enabled: !!profile?.gym_id,
  });

  // Fetch classes for the gym
  const { data: classes, isLoading: classesLoading } = useQuery({
    queryKey: ['classes', profile?.gym_id],
    queryFn: async () => {
      if (!profile?.gym_id) {
        throw new Error('Gym ID not found');
      }

      console.log('Fetching classes for gym_id:', profile.gym_id);

      const { data, error } = await supabase
        .from('classes')
        .select('id, name')
        .eq('gym_id', profile.gym_id)
        .order('name');
        
      if (error) {
        console.error('Error fetching classes:', error);
        throw error;
      }
      
      console.log('Classes fetched:', data);
      return data;
    },
    enabled: !!profile?.gym_id,
  });

  const handleClassToggle = (classId: string, checked: boolean) => {
    if (checked) {
      setSelectedClasses(prev => [...prev, classId]);
    } else {
      setSelectedClasses(prev => prev.filter(id => id !== classId));
    }
  };

  const handleSubmit = async (values: ScheduleFormValues) => {
    setIsSubmitting(true);
    console.log('Creating schedule with values:', { ...values, selectedClasses });
    
    try {
      // Create schedules for the specified number of weeks
      const schedulesToInsert = [];
      const today = new Date();
      
      // Find the next occurrence of the selected day
      const targetDay = values.day_of_week;
      const currentDay = today.getDay();
      let daysToAdd = targetDay - currentDay;
      if (daysToAdd <= 0) {
        daysToAdd += 7; // If the day has passed this week, start next week
      }
      
      const firstOccurrence = new Date(today);
      firstOccurrence.setDate(today.getDate() + daysToAdd);
      
      for (let week = 0; week < values.weeks; week++) {
        const scheduleDate = new Date(firstOccurrence);
        scheduleDate.setDate(firstOccurrence.getDate() + (week * 7));
        
        const baseSchedule = {
          staff_id: values.staff_id,
          date: scheduleDate.toISOString().split('T')[0],
          start_date: scheduleDate.toISOString().split('T')[0],
          day_of_week: values.day_of_week,
          start_time: values.start_time,
          end_time: values.end_time
        };

        // If classes are selected, create one schedule per class
        if (selectedClasses.length > 0) {
          selectedClasses.forEach(classId => {
            schedulesToInsert.push({
              ...baseSchedule,
              class_id: classId
            });
          });
        } else {
          // If no classes selected, create one schedule with null class_id
          schedulesToInsert.push({
            ...baseSchedule,
            class_id: null
          });
        }
      }

      console.log('Inserting schedules:', schedulesToInsert);

      const { error } = await supabase
        .from('staff_schedules')
        .insert(schedulesToInsert);

      if (error) {
        console.error('Error creating schedules:', error);
        throw error;
      }

      console.log('Schedules created successfully');

      toast({
        title: "Recurring schedule created",
        description: `Created ${values.weeks} weekly schedules for ${daysOfWeek.find(d => d.value === values.day_of_week)?.label} from ${values.start_time} to ${values.end_time}${selectedClasses.length > 0 ? ` for ${selectedClasses.length} class(es)` : ' (no specific class)'}.`
      });

      form.reset();
      setSelectedClasses([]);
      onScheduleCreated?.();
    } catch (error) {
      console.error('Error creating schedule:', error);
      toast({
        title: "Error",
        description: "Failed to create staff schedule.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Schedule Staff</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="staff_id">Staff Member</Label>
            <Select value={form.watch('staff_id')} onValueChange={(value) => form.setValue('staff_id', value)}>
              <SelectTrigger>
                <SelectValue placeholder="Select staff member" />
              </SelectTrigger>
              <SelectContent>
                {staff?.map((member) => (
                  <SelectItem key={member.id} value={member.id}>
                    {member.first_name} {member.last_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.formState.errors.staff_id && (
              <p className="text-sm text-red-500">{form.formState.errors.staff_id.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Classes (Optional)</Label>
            <div className="border rounded-md p-3 max-h-32 overflow-y-auto">
              {classesLoading ? (
                <p className="text-sm text-muted-foreground">Loading classes...</p>
              ) : classes && classes.length > 0 ? (
                <div className="space-y-2">
                  {classes.map((classItem) => (
                    <div key={classItem.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={`class-${classItem.id}`}
                        checked={selectedClasses.includes(classItem.id)}
                        onCheckedChange={(checked) => handleClassToggle(classItem.id, checked as boolean)}
                      />
                      <Label 
                        htmlFor={`class-${classItem.id}`}
                        className="text-sm font-normal cursor-pointer"
                      >
                        {classItem.name}
                      </Label>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No classes available</p>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Select one or more classes, or leave empty for general availability
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="day_of_week">Day of Week</Label>
            <Select 
              value={form.watch('day_of_week').toString()} 
              onValueChange={(value) => form.setValue('day_of_week', parseInt(value))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select day of week" />
              </SelectTrigger>
              <SelectContent>
                {daysOfWeek.map((day) => (
                  <SelectItem key={day.value} value={day.value.toString()}>
                    {day.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.formState.errors.day_of_week && (
              <p className="text-sm text-red-500">{form.formState.errors.day_of_week.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="start_time">Start Time</Label>
              <Input
                id="start_time"
                type="time"
                {...form.register('start_time')}
              />
              {form.formState.errors.start_time && (
                <p className="text-sm text-red-500">{form.formState.errors.start_time.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="end_time">End Time</Label>
              <Input
                id="end_time"
                type="time"
                {...form.register('end_time')}
              />
              {form.formState.errors.end_time && (
                <p className="text-sm text-red-500">{form.formState.errors.end_time.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="weeks">Number of weeks</Label>
            <Input
              id="weeks"
              type="number"
              min="1"
              max="52"
              {...form.register('weeks', { valueAsNumber: true })}
            />
            {form.formState.errors.weeks && (
              <p className="text-sm text-red-500">{form.formState.errors.weeks.message}</p>
            )}
            <p className="text-sm text-muted-foreground">
              This will create {form.watch('weeks')} weekly schedules starting from the next {daysOfWeek.find(d => d.value === form.watch('day_of_week'))?.label}.
            </p>
          </div>

          <Button type="submit" disabled={isSubmitting || staffLoading || classesLoading} className="w-full">
            {isSubmitting ? 'Creating Schedule...' : 'Create Schedule'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
