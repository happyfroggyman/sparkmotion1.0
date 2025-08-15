
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
  class_id: z.string().optional()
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
      class_id: undefined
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

  // Fetch classes for the gym filtered by selected day of week
  const selectedDayOfWeek = form.watch('day_of_week');
  const { data: classes, isLoading: classesLoading } = useQuery({
    queryKey: ['gym-classes', profile?.gym_id, selectedDayOfWeek],
    queryFn: async () => {
      if (!profile?.gym_id) {
        throw new Error('Gym ID not found');
      }

      const dayName = daysOfWeek.find(d => d.value === selectedDayOfWeek)?.label;
      console.log('Fetching classes for gym_id:', profile.gym_id, 'and day:', dayName);

      const { data, error } = await supabase
        .from('classes')
        .select('id, name, start_time, end_time, day_of_week')
        .eq('gym_id', profile.gym_id)
        .eq('day_of_week', dayName)
        .order('name');
        
      if (error) {
        console.error('Error fetching classes:', error);
        throw error;
      }
      
      console.log('Classes fetched for', dayName + ':', data);
      return data;
    },
    enabled: !!profile?.gym_id && selectedDayOfWeek !== undefined,
  });

  const handleSubmit = async (values: ScheduleFormValues) => {
    setIsSubmitting(true);
    console.log('Creating schedule with values:', values);
    
    try {
      // Create multiple schedules for the specified number of weeks
      const schedules = [];
      const today = new Date();
      
      // Find the next occurrence of the selected day
      const targetDay = values.day_of_week;
      const currentDay = today.getDay();
      let daysToAdd = targetDay - currentDay;
      
      // If the target day is today or has passed this week, start next week
      if (daysToAdd <= 0) {
        daysToAdd += 7;
      }
      
      const firstOccurrence = new Date(today);
      firstOccurrence.setDate(today.getDate() + daysToAdd);
      
      console.log('First occurrence will be:', firstOccurrence.toISOString().split('T')[0]);
      
      for (let week = 0; week < values.weeks; week++) {
        const scheduleDate = new Date(firstOccurrence);
        scheduleDate.setDate(firstOccurrence.getDate() + (week * 7));
        
        schedules.push({
          staff_id: values.staff_id,
          date: scheduleDate.toISOString().split('T')[0],
          start_date: scheduleDate.toISOString().split('T')[0],
          day_of_week: values.day_of_week,
          start_time: values.start_time,
          end_time: values.end_time,
          gym_id: profile.gym_id,
          class_id: values.class_id || null
        });
      }

      console.log('Inserting schedules:', schedules);

      const { error } = await supabase
        .from('staff_schedules')
        .insert(schedules);

      if (error) {
        console.error('Error creating schedules:', error);
        throw error;
      }

      console.log('Schedules created successfully');

      toast({
        title: "Recurring schedule created",
        description: `Created ${values.weeks} weekly schedules for ${daysOfWeek.find(d => d.value === values.day_of_week)?.label} from ${values.start_time} to ${values.end_time}.`
      });

      form.reset();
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

          <div className="space-y-2">
            <Label htmlFor="class_id">Class Assignment (Optional)</Label>
            <Select value={form.watch('class_id') || undefined} onValueChange={(value) => form.setValue('class_id', value || undefined)}>
              <SelectTrigger>
                <SelectValue placeholder={
                  classesLoading ? "Loading classes..." : 
                  !classes?.length ? "No classes available for selected day" : 
                  "No class assignment"
                } />
              </SelectTrigger>
              <SelectContent>
                {classes?.map((classItem) => (
                  <SelectItem key={classItem.id} value={classItem.id}>
                    {classItem.name} ({classItem.start_time} - {classItem.end_time})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.formState.errors.class_id && (
              <p className="text-sm text-red-500">{form.formState.errors.class_id.message}</p>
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
