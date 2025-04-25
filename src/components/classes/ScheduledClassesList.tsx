
import React from 'react';
import { Button } from "@/components/ui/button";
import { Loader2, Trash2 } from 'lucide-react';
import { format } from 'date-fns';

interface ScheduledClass {
  id: string;
  class_type_id: string;
  name: string;
  date?: string;
  start_time: string;
  end_time: string;
  instructor: string;
  max_students: number;
  recurrence_type: 'recurring' | 'one-time';
  day_of_week?: string;
}

interface ScheduledClassesListProps {
  classes: ScheduledClass[];
  onEdit: (classId: string) => void;
  onDelete: (classId: string) => void;
  deleteLoading: string | null;
}

export default function ScheduledClassesList({ classes, onEdit, onDelete, deleteLoading }: ScheduledClassesListProps) {
  const getDateDisplay = (classDate: string | undefined, dayOfWeek: string | undefined, recurrenceType: 'recurring' | 'one-time') => {
    if (recurrenceType === 'one-time' && classDate) {
      return format(new Date(classDate), 'MMM d, yyyy');
    }
    
    if (recurrenceType === 'recurring' && dayOfWeek) {
      return `Every ${dayOfWeek}`;
    }

    return '-';
  };

  return (
    <div>
      <h2 className="text-2xl font-bold">Scheduled Classes</h2>
      <div className="mt-4">
        <div className="grid grid-cols-6 gap-4 font-medium text-gray-700 border-b py-2">
          <span>Name</span>
          <span>Date</span>
          <span>Time</span>
          <span>Instructor</span>
          <span>Max Students</span>
          <span>Actions</span>
        </div>
        {classes.length === 0 ? (
          <p className="py-2">No scheduled classes found.</p>
        ) : (
          classes.map((classItem) => (
            <div key={classItem.id} className="grid grid-cols-6 gap-4 border-b py-2 items-center">
              <span>{classItem.name}</span>
              <span>{getDateDisplay(classItem.date, classItem.day_of_week, classItem.recurrence_type)}</span>
              <span>{`${classItem.start_time} - ${classItem.end_time}`}</span>
              <span>{classItem.instructor}</span>
              <span>{classItem.max_students}</span>
              <div className="flex space-x-2">
                <Button variant="ghost" size="sm" onClick={() => onEdit(classItem.id)}>
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onDelete(classItem.id)}
                  disabled={deleteLoading === classItem.id}
                >
                  {deleteLoading === classItem.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4 text-destructive" />
                  )}
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
