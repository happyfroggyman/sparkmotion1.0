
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
  start_time: string;
  end_time: string;
  status: string;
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
              <Label htmlFor="start_time">Start Time</Label>
              <Input
                id="start_time"
                type="time"
                value={editedSchedule.start_time.substring(0, 5)}
                onChange={(e) => handleTimeChange('start_time', e.target.value)}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="end_time">End Time</Label>
              <Input
                id="end_time"
                type="time"
                value={editedSchedule.end_time.substring(0, 5)}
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
