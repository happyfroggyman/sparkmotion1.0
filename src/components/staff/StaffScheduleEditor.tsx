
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
  time: string;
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
  
  const handleInputChange = (field: keyof Schedule, value: string | number) => {
    setEditedSchedule(prev => ({ ...prev, [field]: value }));
  };
  
  const handleTimeChange = (time: string) => {
    // Add seconds to the time string if it doesn't have them
    const formattedTime = time.includes(':') && time.split(':').length === 2
      ? `${time}:00`
      : time;
      
    handleInputChange('time', formattedTime);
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
              <Label htmlFor="time">Time</Label>
              <Input
                id="time"
                type="time"
                value={editedSchedule.time.substring(0, 5)}
                onChange={(e) => handleTimeChange(e.target.value)}
              />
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
