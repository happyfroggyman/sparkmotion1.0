import React, { useState, useEffect } from 'react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from '@radix-ui/react-toast';

interface ClassType {
  id: string;
  name: string;
}

interface StaffUser {
  id: string;
  first_name: string;
  last_name: string;
  name: string;
}

interface ClassFormProps {
  classTypes: ClassType[];
  staffUsers: StaffUser[];
  initialData?: {
    id?: string;
    class_type_id: string;
    name: string;
    date?: string;
    start_time: string;
    end_time: string;
    instructor: string;
    max_students: number;
    recurrence_type: 'recurring' | 'one-time';
    day_of_week?: string;
  };
  onSubmit: (data: {
    id?: string;
    class_type_id: string;
    name: string;
    date?: string;
    start_time: string;
    end_time: string;
    instructor: string;
    max_students: number;
    recurrence_type: 'recurring' | 'one-time';
    day_of_week?: string;
  }) => Promise<void>;
  onCancel: () => void;
  loading: boolean;
}

export default function ClassForm({ classTypes, staffUsers, initialData, onSubmit, onCancel, loading }: ClassFormProps) {
  const [classTypeId, setClassTypeId] = useState(initialData?.class_type_id || '');
  const [className, setClassName] = useState(initialData?.name || '');
  const [date, setDate] = useState(initialData?.date || '');
  const [dayOfWeek, setDayOfWeek] = useState(initialData?.day_of_week || '');
  const [startTime, setStartTime] = useState(initialData?.start_time || '');
  const [endTime, setEndTime] = useState(initialData?.end_time || '');
  const [instructorId, setInstructorId] = useState('');
  const [maxStudents, setMaxStudents] = useState(initialData?.max_students?.toString() || '');
  const [recurrenceType, setRecurrenceType] = useState<'recurring' | 'one-time'>(initialData?.recurrence_type || 'recurring');

  const daysOfWeek = [
    'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'
  ];

  // Set default instructor and class type when data loads
  useEffect(() => {
    if (classTypes.length > 0 && !classTypeId) {
      setClassTypeId(classTypes[0].id);
    }
  }, [classTypes, classTypeId]);

  useEffect(() => {
    if (staffUsers.length > 0) {
      if (initialData?.instructor) {
        const matchingStaff = staffUsers.find(staff => staff.name === initialData.instructor);
        setInstructorId(matchingStaff ? matchingStaff.id : staffUsers[0].id);
      } else {
        setInstructorId(staffUsers[0].id);
      }
    }
  }, [staffUsers, initialData?.instructor]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!classTypeId) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please select a class type.",
      });
      return;
    }

    if (!instructorId) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please select an instructor.",
      });
      return;
    }

    if (recurrenceType === 'recurring' && !dayOfWeek) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please select a day of the week.",
      });
      return;
    }

    if (recurrenceType === 'one-time' && !date) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please select a date.",
      });
      return;
    }

    const selectedInstructor = staffUsers.find(staff => staff.id === instructorId)?.name || '';

    const classData = {
      ...(initialData?.id && { id: initialData.id }),
      class_type_id: classTypeId,
      name: className,
      date: recurrenceType === 'one-time' ? date : undefined,
      start_time: startTime,
      end_time: endTime,
      instructor: selectedInstructor,
      max_students: parseInt(maxStudents),
      recurrence_type: recurrenceType,
      day_of_week: recurrenceType === 'recurring' ? dayOfWeek : undefined
    };

    await onSubmit(classData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="classType" className="block text-sm font-medium text-gray-700">
          Class Type
        </label>
        <Select value={classTypeId} onValueChange={setClassTypeId} required>
          <SelectTrigger id="classType">
            <SelectValue placeholder="Select a class type" />
          </SelectTrigger>
          <SelectContent>
            {classTypes.map((classType) => (
              <SelectItem key={classType.id} value={classType.id}>
                {classType.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <label htmlFor="className" className="block text-sm font-medium text-gray-700">
          Class Name
        </label>
        <Input
          id="className"
          type="text"
          value={className}
          onChange={(e) => setClassName(e.target.value)}
          placeholder="e.g. Beginner Gymnastics"
          required
        />
      </div>
      <div>
        <label htmlFor="recurrenceSelect" className="block text-sm font-medium text-gray-700">
          Recurrence
        </label>
        <Select value={recurrenceType} onValueChange={(value: 'recurring' | 'one-time') => setRecurrenceType(value)} required>
          <SelectTrigger id="recurrenceSelect">
            <SelectValue placeholder="Select recurrence" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="recurring">Recurring</SelectItem>
            <SelectItem value="one-time">One-Time</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {recurrenceType === 'recurring' ? (
        <div>
          <label htmlFor="dayOfWeek" className="block text-sm font-medium text-gray-700">
            Day of Week
          </label>
          <Select value={dayOfWeek} onValueChange={setDayOfWeek} required>
            <SelectTrigger id="dayOfWeek">
              <SelectValue placeholder="Select a day" />
            </SelectTrigger>
            <SelectContent>
              {daysOfWeek.map(day => (
                <SelectItem key={day} value={day}>
                  {day}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : (
        <div>
          <label htmlFor="date" className="block text-sm font-medium text-gray-700">
            Date
          </label>
          <Input
            id="date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>
      )}
      <div>
        <label htmlFor="startTime" className="block text-sm font-medium text-gray-700">
          Start Time
        </label>
        <Input
          id="startTime"
          type="time"
          value={startTime}
          onChange={(e) => setStartTime(e.target.value)}
          required
        />
      </div>
      <div>
        <label htmlFor="endTime" className="block text-sm font-medium text-gray-700">
          End Time
        </label>
        <Input
          id="endTime"
          type="time"
          value={endTime}
          onChange={(e) => setEndTime(e.target.value)}
          required
        />
      </div>
      <div>
        <label htmlFor="instructor" className="block text-sm font-medium text-gray-700">
          Instructor
        </label>
        <Select value={instructorId} onValueChange={setInstructorId} required>
          <SelectTrigger id="instructor">
            <SelectValue placeholder="Select an instructor" />
          </SelectTrigger>
          <SelectContent>
            {staffUsers.map((staff) => (
              <SelectItem key={staff.id} value={staff.id}>
                {staff.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <label htmlFor="maxStudents" className="block text-sm font-medium text-gray-700">
          Max Students
        </label>
        <Input
          id="maxStudents"
          type="number"
          value={maxStudents}
          onChange={(e) => setMaxStudents(e.target.value)}
          required
        />
      </div>
      <div className="flex space-x-2">
        <Button type="submit" disabled={loading}>
          {loading ? 'Saving...' : initialData?.id ? 'Update Class' : 'Add Class'}
        </Button>
        {initialData?.id && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
