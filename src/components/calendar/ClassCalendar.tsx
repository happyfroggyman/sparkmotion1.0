
import { useState } from 'react';
import { addDays, format, startOfWeek, isSameDay, addWeeks, subWeeks } from 'date-fns';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';

// Mocked class data
const mockClasses = [
  { id: 1, name: 'Beginner Gymnastics', time: '09:00 - 10:00', color: 'bg-gym-purple', students: 12 },
  { id: 2, name: 'Intermediate Tumbling', time: '10:30 - 12:00', color: 'bg-gym-blue', students: 8 },
  { id: 3, name: 'Advanced Beam', time: '13:00 - 14:30', color: 'bg-gym-coral', students: 6 },
  { id: 4, name: 'Toddler Play', time: '15:00 - 16:00', color: 'bg-gym-yellow', students: 15 },
  { id: 5, name: 'Teen Gymnastics', time: '16:30 - 18:00', color: 'bg-gym-teal', students: 10 },
];

const times = [
  '9:00 AM', '10:00 AM', '11:00 AM', '12:00 PM',
  '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM', '6:00 PM'
];

interface ClassItemProps {
  name: string;
  time: string;
  color: string;
  students: number;
}

function ClassItem({ name, time, color, students }: ClassItemProps) {
  return (
    <div className={`rounded-md p-2 mb-2 text-white ${color}`}>
      <div className="font-medium">{name}</div>
      <div className="text-xs opacity-90">{time}</div>
      <div className="text-xs mt-1">{students} students</div>
    </div>
  );
}

export function ClassCalendar() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState<'day' | 'week'>('week');
  
  const startDate = startOfWeek(currentDate, { weekStartsOn: 1 });
  
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(startDate, i));
  
  const goToPreviousWeek = () => setCurrentDate(subWeeks(currentDate, 1));
  const goToNextWeek = () => setCurrentDate(addWeeks(currentDate, 1));
  
  // Get random classes for the day based on the date
  const getClassesForDay = (date: Date) => {
    const day = date.getDay();
    // Return different classes for different days
    return mockClasses.filter(() => Math.random() > 0.5);
  };
  
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center">
        <div className="flex-1">
          <CardTitle className="text-xl">Class Schedule</CardTitle>
          <p className="text-sm text-muted-foreground">
            {format(startDate, 'MMMM d, yyyy')} - {format(addDays(startDate, 6), 'MMMM d, yyyy')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={goToPreviousWeek}
            aria-label="Previous week"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={goToNextWeek}
            aria-label="Next week"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-7 gap-2 mb-4">
          {weekDays.map((day) => (
            <div 
              key={day.toString()} 
              className={cn(
                "text-center py-2 font-medium rounded-md text-sm",
                isSameDay(day, new Date()) && "bg-primary/10 text-primary"
              )}
            >
              <div>{format(day, 'EEE')}</div>
              <div className="text-xl">{format(day, 'd')}</div>
            </div>
          ))}
        </div>
        
        <div className="grid grid-cols-7 gap-2 h-full">
          {weekDays.map((day) => (
            <div 
              key={day.toString()} 
              className="min-h-[200px] border rounded-md p-2 relative"
            >
              {getClassesForDay(day).map((cls) => (
                <ClassItem
                  key={cls.id}
                  name={cls.name}
                  time={cls.time}
                  color={cls.color}
                  students={cls.students}
                />
              ))}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
