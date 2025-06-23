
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
  date: z.string().min(1, 'Please select a date'),
  start_time: z.string().min(1, 'Please enter start time'),
  end_time: z.string().min(1, 'Please enter end time'),
  recurring: z.boolean().default(false),
  weeks: z.number().min(1).max(52).default(4)
});

type ScheduleFormValues = z.infer<typeof scheduleFormSchema>;

export function StaffScheduleForm({ onScheduleCreated }: { onScheduleCreated?: () => void }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const { profile } = useAuth();

  const form = useForm<ScheduleFormValues>({
    resolver: zodResolver(scheduleFormSchema),
    defaultValues: {
      staff_id: '',
      date: '',
      start_time: '09:00',
      end_time: '17:00',
      recurring: false,
      weeks: 4
    }
  });

  // Fetch staff members for the gym
  const { data: staff, isLoading: staffLoading } = useQuery({
    queryKey: ['staff-members', profile?.gym_id],
    queryFn: async () => {
      if (!profile?.gym_id) {
        throw new Error('Gym ID not found');
      }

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
      
      return data;
    },
    enabled: !!profile?.gym_id,
  });

  const handleSubmit = async (values: ScheduleFormValues) => {
    setIsSubmitting(true);
    try {
      if (values.recurring) {
        // Create multiple schedules for recurring pattern
        const schedules = [];
        const startDate = new Date(values.date);
        
        for (let week = 0; week < values.weeks; week++) {
          const scheduleDate = new Date(startDate);
          scheduleDate.setDate(startDate.getDate() + (week * 7));
          
          schedules.push({
            staff_id: values.staff_id,
            date: scheduleDate.toISOString().split('T')[0],
            start_time: values.start_time,
            end_time: values.end_time,
            status: 'scheduled'
          });
        }

        const { error } = await supabase
          .from('staff_schedules')
          .insert(schedules);

        if (error) throw error;

        toast({
          title: "Recurring schedule created",
          description: `Created ${values.weeks} weekly schedules for staff member.`
        });
      } else {
        // Create single schedule
        const { error } = await supabase
          .from('staff_schedules')
          .insert({
            staff_id: values.staff_id,
            date: values.date,
            start_time: values.start_time,
            end_time: values.end_time,
            status: 'scheduled'
          });

        if (error) throw error;

        toast({
          title: "Schedule created",
          description: "Staff schedule has been created successfully."
        });
      }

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

  const isRecurring = form.watch('recurring');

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
            <Label htmlFor="date">Date</Label>
            <Input
              id="date"
              type="date"
              {...form.register('date')}
            />
            {form.formState.errors.date && (
              <p className="text-sm text-red-500">{form.formState.errors.date.message}</p>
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

          <div className="flex items-center space-x-2">
            <Checkbox
              id="recurring"
              checked={form.watch('recurring')}
              onCheckedChange={(checked) => form.setValue('recurring', !!checked)}
            />
            <Label htmlFor="recurring" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
              Create recurring weekly schedule
            </Label>
          </div>

          {isRecurring && (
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
                This will create {form.watch('weeks')} weekly schedules starting from the selected date.
              </p>
            </div>
          )}

          <Button type="submit" disabled={isSubmitting || staffLoading} className="w-full">
            {isSubmitting ? 'Creating Schedule...' : 'Create Schedule'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
