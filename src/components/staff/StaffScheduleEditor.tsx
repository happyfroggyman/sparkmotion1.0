
import { useState } from 'react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';

type Schedule = {
  id: string;
  staff_id: string;
  date: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  class_id?: string;
  gym_id?: string;
};

const daysOfWeek = [
  { value: 0, label: 'Sunday' },
  { value: 1, label: 'Monday' },
  { value: 2, label: 'Tuesday' },
  { value: 3, label: 'Wednesday' },
  { value: 4, label: 'Thursday' },
  { value: 5, label: 'Friday' },
  { value: 6, label: 'Saturday' },
];

interface StaffScheduleEditorProps {
  schedule: Schedule;
  staffName: string;
  date: Date;
  onSave: (schedule: Schedule) => void;
  onCancel: () => void;
}

export function StaffScheduleEditor({ schedule, staffName, date, onSave, onCancel }: StaffScheduleEditorProps) {
  const [editedSchedule, setEditedSchedule] = useState<Schedule>({...schedule});
  const [error, setError] = useState<string>('');
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();
  const { profile } = useAuth();

  // Fetch classes for the gym filtered by selected day of week
  const selectedDayOfWeek = editedSchedule.day_of_week;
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
  
  const handleInputChange = (field: keyof Schedule, value: string | number | undefined) => {
    setEditedSchedule(prev => ({ ...prev, [field]: value }));
    setError(''); // Clear error when user makes changes
  };
  
  const handleTimeChange = (field: 'start_time' | 'end_time', time: string) => {
    // Add seconds to the time string if it doesn't have them
    const formattedTime = time.includes(':') && time.split(':').length === 2
      ? `${time}:00`
      : time;
      
    handleInputChange(field, formattedTime);
  };

  const validateAndSave = () => {
    // Validate that end time is after start time
    if (editedSchedule.start_time && editedSchedule.end_time) {
      const start = new Date(`1970-01-01T${editedSchedule.start_time}`);
      const end = new Date(`1970-01-01T${editedSchedule.end_time}`);
      
      if (end <= start) {
        setError('End time must be after start time');
        return;
      }
    }
    
    onSave(editedSchedule);
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    
    try {
      const { error } = await supabase
        .from('staff_schedules')
        .delete()
        .eq('id', schedule.id);
        
      if (error) {
        console.error('Error deleting schedule:', error);
        toast({
          title: "Error",
          description: "Failed to delete schedule.",
          variant: "destructive"
        });
      } else {
        toast({
          title: "Schedule deleted",
          description: "Staff schedule has been deleted successfully."
        });
        onCancel(); // Close the editor and refresh the parent component
      }
    } catch (error) {
      console.error('Error deleting schedule:', error);
      toast({
        title: "Error",
        description: "Failed to delete schedule.",
        variant: "destructive"
      });
    } finally {
      setIsDeleting(false);
    }
  };
  
  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <Card className="max-w-md w-full" role="dialog" aria-labelledby="schedule-editor-title" aria-describedby="schedule-editor-description">
        <CardHeader>
          <CardTitle id="schedule-editor-title">
            {schedule.id ? 'Edit Schedule' : 'Add Schedule'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Staff Member</Label>
              <div className="p-2 bg-muted rounded">{staffName}</div>
            </div>
            
            <div className="space-y-2">
              <Label>Date</Label>
              <div className="p-2 bg-muted rounded">{format(date, 'EEEE, MMMM d, yyyy')}</div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="day_of_week">Day of Week</Label>
              <Select 
                value={editedSchedule.day_of_week.toString()} 
                onValueChange={(value) => handleInputChange('day_of_week', parseInt(value))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select day of week" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {daysOfWeek.map((day) => (
                      <SelectItem key={day.value} value={day.value.toString()}>
                        {day.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="class_id">Class Assignment (Optional)</Label>
              <Select 
                value={editedSchedule.class_id || undefined} 
                onValueChange={(value) => handleInputChange('class_id', value || undefined)}
                disabled={classesLoading}
              >
                <SelectTrigger>
                  <SelectValue placeholder={
                    classesLoading ? "Loading classes..." : 
                    !classes?.length ? "No classes available for selected day" : 
                    "No class assignment"
                  } />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {classes?.map((classItem) => (
                      <SelectItem key={classItem.id} value={classItem.id}>
                        {classItem.name} ({classItem.start_time} - {classItem.end_time})
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="start_time">Start Time</Label>
                <Input
                  id="start_time"
                  type="time"
                  value={editedSchedule.start_time?.substring(0, 5) || ''}
                  onChange={(e) => handleTimeChange('start_time', e.target.value)}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="end_time">End Time</Label>
                <Input
                  id="end_time"
                  type="time"
                  value={editedSchedule.end_time?.substring(0, 5) || ''}
                  onChange={(e) => handleTimeChange('end_time', e.target.value)}
                />
              </div>
            </div>
            
            {error && (
              <p className="text-sm text-red-500">{error}</p>
            )}
          </div>
          <div id="schedule-editor-description" className="sr-only">
            Edit staff schedule with start and end times for the selected day
          </div>
        </CardContent>
        <CardFooter className="flex justify-between">
          <div className="flex gap-2">
            <Button variant="outline" onClick={onCancel}>Cancel</Button>
            {schedule.id && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" size="sm" disabled={isDeleting}>
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete Schedule</AlertDialogTitle>
                    <AlertDialogDescription>
                      Are you sure you want to delete this schedule for {staffName} on {format(date, 'EEEE, MMMM d, yyyy')}? This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDelete} disabled={isDeleting}>
                      {isDeleting ? 'Deleting...' : 'Delete'}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
          <Button onClick={validateAndSave}>
            {schedule.id ? 'Save Changes' : 'Add Schedule'}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
