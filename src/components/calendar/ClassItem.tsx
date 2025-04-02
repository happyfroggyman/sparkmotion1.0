
import React from 'react';

const CLASS_COLORS = [
  'bg-gym-blue',
  'bg-gym-purple',
  'bg-gym-coral',
  'bg-green-500',
  'bg-amber-500',
  'bg-rose-500',
];

// Define the interface to match the Supabase classes table schema
export interface Class {
  id: string;
  gym_id: string;
  name: string;
  date: string;
  start_time: string;
  end_time: string;
  instructor: string;
  max_students: number;
  created_at: string;
  schedule?: string; // Making this optional for compatibility
}

interface ClassItemProps {
  classData: Class;
}

export function ClassItem({ classData }: ClassItemProps) {
  // Derive a consistent color based on the class name
  const colorIndex = classData.name.length % CLASS_COLORS.length;
  const color = CLASS_COLORS[colorIndex];

  // Format the time for display
  const formatTime = (timeStr: string) => {
    try {
      const [hours, minutes] = timeStr.split(':');
      const date = new Date();
      date.setHours(parseInt(hours));
      date.setMinutes(parseInt(minutes));
      return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    } catch (e) {
      return timeStr;
    }
  };

  const startTime = formatTime(classData.start_time);
  const endTime = formatTime(classData.end_time);
  
  return (
    <div className={`rounded-md p-2 mb-2 text-white ${color}`}>
      <div className="font-medium">{classData.name}</div>
      <div className="text-xs opacity-90">{startTime} - {endTime}</div>
      <div className="text-xs mt-1">{classData.instructor}</div>
      <div className="text-xs mt-1">{classData.max_students} students</div>
    </div>
  );
}

export default ClassItem;
