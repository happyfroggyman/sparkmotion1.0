
import { useState } from 'react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

type Schedule = {
  id: string;
  staff_id: string;
  date: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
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
  
  const handleInputChange = (field: keyof Schedule, value: string | number) => {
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
          <Button variant="outline" onClick={onCancel}>Cancel</Button>
          <Button onClick={validateAndSave}>
            {schedule.id ? 'Save Changes' : 'Add Schedule'}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
