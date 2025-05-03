
import { useState } from 'react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Class } from '@/types/Class';

type Schedule = {
  id: string;
  staff_id: string;
  date: string;
  start_time: string;
  end_time: string;
  status: string;
  class_id?: string;
};

interface StaffScheduleEditorProps {
  schedule: Schedule;
  staffName: string;
  date: Date;
  onSave: (schedule: Schedule) => void;
  onCancel: () => void;
}

export function StaffScheduleEditor({ schedule, staffName, date, onSave, onCancel }: StaffScheduleEditorProps) {
  const [editedSchedule, setEditedSchedule] = useState<Schedule>({...schedule});
  const { profile } = useAuth();
  
  const handleInputChange = (field: keyof Schedule, value: string) => {
    setEditedSchedule(prev => ({ ...prev, [field]: value }));
  };
  
  const handleTimeChange = (field: 'start_time' | 'end_time', time: string) => {
    // Add seconds to the time string if it doesn't have them
    const formattedTime = time.includes(':') && time.split(':').length === 2
      ? `${time}:00`
      : time;
      
    handleInputChange(field, formattedTime);
  };
  
  // Fetch classes for the dropdown
  const { data: classes = [] } = useQuery({
    queryKey: ['classes-for-staff-schedule', profile?.gym_id, format(date, 'yyyy-MM-dd')],
    queryFn: async () => {
      if (!profile?.gym_id) return [];
      
      const { data, error } = await supabase
        .from('classes')
        .select('id, name, start_time, end_time')
        .eq('gym_id', profile.gym_id)
        .eq('date', format(date, 'yyyy-MM-dd'));
        
      if (error) {
        console.error('Error fetching classes for staff schedule:', error);
        return [];
      }
      
      return data as Class[];
    },
    enabled: !!profile?.gym_id,
  });
  
  // When a class is selected, update the start and end times
  const handleClassSelection = (classId: string) => {
    handleInputChange('class_id', classId);
    
    const selectedClass = classes.find(c => c.id === classId);
    if (selectedClass) {
      handleInputChange('start_time', selectedClass.start_time);
      handleInputChange('end_time', selectedClass.end_time);
    }
  };
  
  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <Card className="max-w-md w-full">
        <CardHeader>
          <CardTitle>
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
              <Label htmlFor="class_id">Assign to Class (Optional)</Label>
              <Select 
                value={editedSchedule.class_id || ''} 
                onValueChange={handleClassSelection}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a class" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="">No specific class</SelectItem>
                    {classes.map((classItem) => (
                      <SelectItem key={classItem.id} value={classItem.id}>
                        {classItem.name} ({classItem.start_time?.substring(0, 5)} - {classItem.end_time?.substring(0, 5)})
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            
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
            
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select 
                value={editedSchedule.status} 
                onValueChange={(value) => handleInputChange('status', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="scheduled">Scheduled</SelectItem>
                    <SelectItem value="confirmed">Confirmed</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex justify-between">
          <Button variant="outline" onClick={onCancel}>Cancel</Button>
          <Button onClick={() => onSave(editedSchedule)}>
            {schedule.id ? 'Save Changes' : 'Add Schedule'}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
