
import React from 'react';

const CLASS_COLORS = [
  'bg-gym-blue',
  'bg-gym-purple',
  'bg-gym-coral',
  'bg-green-500',
  'bg-amber-500',
  'bg-rose-500',
];

interface Class {
  id: string;
  name: string;
  date: string;
  start_time: string;
  end_time: string;
  instructor: string;
  max_students: number;
  gym_id: string;
  created_at: string;
}

interface TimeSlotClassItemProps {
  classData: Class;
  heightPerHour: number;
}

export function TimeSlotClassItem({ classData, heightPerHour }: TimeSlotClassItemProps) {
  const colorIndex = classData.name.length % CLASS_COLORS.length;
  const color = CLASS_COLORS[colorIndex];
  
  // Calculate position and height
  const calculatePosition = () => {
    try {
      const [startHour, startMinute] = classData.start_time.split(':').map(Number);
      const [endHour, endMinute] = classData.end_time.split(':').map(Number);
      
      // Calculate how far from the top (9AM is our start)
      const startTimeInMinutes = (startHour - 9) * 60 + startMinute;
      const endTimeInMinutes = (endHour - 9) * 60 + endMinute;
      
      // Calculate the top position and height
      const topPosition = (startTimeInMinutes / 60) * heightPerHour;
      const height = ((endTimeInMinutes - startTimeInMinutes) / 60) * heightPerHour;
      
      return { top: topPosition, height };
    } catch (e) {
      console.error("Error calculating position:", e);
      return { top: 0, height: heightPerHour };
    }
  };

  const { top, height } = calculatePosition();
  
  return (
    <div
      className={`absolute left-0 right-0 mx-1 rounded-md p-2 overflow-hidden ${color} text-white`}
      style={{ top: `${top}px`, height: `${height}px` }}
    >
      <div className="font-medium text-xs whitespace-nowrap overflow-hidden text-ellipsis">
        {classData.name}
      </div>
      {height > 40 && (
        <>
          <div className="text-xs opacity-90 whitespace-nowrap overflow-hidden text-ellipsis">
            {classData.instructor}
          </div>
          {height > 60 && (
            <div className="text-xs whitespace-nowrap overflow-hidden text-ellipsis">
              {classData.max_students} students
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default TimeSlotClassItem;
