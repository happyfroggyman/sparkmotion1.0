
import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { format } from 'date-fns';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Check, ChevronsUpDown } from "lucide-react";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from "@/components/ui/command";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { toast } from '@/hooks/use-toast';

// Import the AttendanceRecord interface
import { AttendanceRecord } from '@/types/Attendance';

// Updated Class interface that matches our database schema
interface Class {
  id: string;
  gym_id: string;
  name: string;
  date: string;
  start_time: string;
  end_time: string;
  instructor: string;
  max_students: number;
  created_at?: string;
  class_type_id?: string;
  is_recurring: boolean;
  day_of_week?: string;
}

// Using named export to match import in StaffPortal.tsx
export function StaffAttendance() {
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [selectedClass, setSelectedClass] = useState<Class | null>(null);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const { profile: staff } = useAuth();
  const [open, setOpen] = React.useState(false)

  // Fetch classes for the logged-in staff member
  const { data: classes } = useQuery({
    queryKey: ['staff-classes', staff?.id],
    queryFn: async () => {
      if (!staff?.id) return [];

      const { data: result, error } = await supabase
        .from('classes')
        .select('*')
        .eq('instructor', staff.id);

      if (error) {
        console.error('Error fetching classes:', error);
        throw error;
      }

      return result as Class[];
    },
  });

  useEffect(() => {
    const fetchAttendance = async () => {
      if (!staff?.id || !date || !selectedClass?.id) return;

      const formattedDate = format(date, 'yyyy-MM-dd');

      try {
        // Use the attendance table with the correct schema
        const { data, error } = await supabase
          .from('attendance')
          .select('*')
          .eq('class_id', selectedClass.id)
          .eq('date', formattedDate);

        if (error) {
          console.error('Error fetching attendance:', error);
          toast({
            title: "Error",
            description: `Failed to fetch attendance: ${error.message}`,
            variant: "destructive"
          });
          return;
        }

        // Cast data to AttendanceRecord[] since the schema matches now
        setAttendanceRecords(data as unknown as AttendanceRecord[]);
      } catch (err) {
        console.error('Unexpected error:', err);
      }
    };

    fetchAttendance();
  }, [staff?.id, date, selectedClass?.id]);

  const handleAttendanceChange = async (classId: string, studentId: string, status: string) => {
    if (!staff?.id || !date) return;

    const formattedDate = format(date, 'yyyy-MM-dd');

    try {
      // Check if the record already exists
      const existingRecord = attendanceRecords.find(
        (record) => record.class_id === classId && record.student_id === studentId && record.date === formattedDate
      );

      if (existingRecord) {
        // Update existing record
        const { error } = await supabase
          .from('attendance')
          .update({ status })
          .eq('id', existingRecord.id);

        if (error) {
          console.error('Error updating attendance:', error);
          toast({
            title: "Error",
            description: `Failed to update attendance: ${error.message}`,
            variant: "destructive"
          });
          return;
        }

        setAttendanceRecords(
          attendanceRecords.map((record) =>
            record.id === existingRecord.id ? { ...record, status } : record
          )
        );
      } else {
        // Insert new record
        const { data, error } = await supabase
          .from('attendance')
          .insert([
            {
              class_id: classId,
              student_id: studentId,
              date: formattedDate,
              status,
            },
          ])
          .select('*');

        if (error) {
          console.error('Error inserting attendance:', error);
          toast({
            title: "Error",
            description: `Failed to insert attendance: ${error.message}`,
            variant: "destructive"
          });
          return;
        }

        setAttendanceRecords([...attendanceRecords, ...(data as unknown as AttendanceRecord[] || [])]);
      }
    } catch (err) {
      console.error('Unexpected error:', err);
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-semibold mb-4">Staff Attendance</h1>

      <div className="flex flex-col md:flex-row items-center justify-between mb-4">
        {/* Date Picker */}
        <div className="mb-2 md:mb-0">
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant={"outline"}
                className={cn(
                  "w-[300px] justify-start text-left font-normal",
                  !date && "text-muted-foreground"
                )}
              >
                {date ? format(date, "PPP") : <span>Pick a date</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={date}
                onSelect={setDate}
                disabled={(date) =>
                  date > new Date() || date < new Date('2023-01-01')
                }
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>

        {/* Class Selection */}
        <div>
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={open}
                className="w-[300px] justify-between"
              >
                {selectedClass ? (
                  <>
                    <Check className="mr-2 h-4 w-4" />
                    {selectedClass.name}
                  </>
                ) : (
                  "Select Class"
                )}
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[300px] p-0">
              <Command>
                <CommandList>
                  <CommandInput placeholder="Search class..." />
                  <CommandEmpty>No class found.</CommandEmpty>
                  <CommandGroup>
                    {classes?.map((cls) => (
                      <CommandItem
                        key={cls.id}
                        value={cls.name}
                        onSelect={() => {
                          setSelectedClass(cls);
                          setOpen(false);
                        }}
                      >
                        <Check
                          className={cn(
                            "mr-2 h-4 w-4",
                            selectedClass?.id === cls.id ? "opacity-100" : "opacity-0"
                          )}
                        />
                        {cls.name}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
                <CommandSeparator />
              </Command>
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {/* Attendance Form */}
      {selectedClass && date && (
        <div className="rounded-md border">
          <div className="grid gap-4 p-4">
            <div className="space-y-2">
              <h2 className="text-lg font-medium tracking-tight">
                Mark Attendance for {selectedClass.name} on {format(date, 'PPP')}
              </h2>
              <p className="text-sm text-muted-foreground">
                Select the students who are present for the class.
              </p>
            </div>
            <Separator />
            <ScrollArea className="h-[200px] w-full rounded-md border">
              <div className="p-4">
                {/* Example Student List (Replace with actual student data) */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between space-x-2">
                    <Label htmlFor="student1">Student 1</Label>
                    <Input
                      type="checkbox"
                      id="student1"
                      defaultChecked={attendanceRecords.some(record => record.class_id === selectedClass.id && record.student_id === 'student1' && record.status === 'present')}
                      onChange={(e) => handleAttendanceChange(selectedClass.id, 'student1', e.target.checked ? 'present' : 'absent')}
                    />
                  </div>
                  <div className="flex items-center justify-between space-x-2">
                    <Label htmlFor="student2">Student 2</Label>
                    <Input
                      type="checkbox"
                      id="student2"
                      defaultChecked={attendanceRecords.some(record => record.class_id === selectedClass.id && record.student_id === 'student2' && record.status === 'present')}
                      onChange={(e) => handleAttendanceChange(selectedClass.id, 'student2', e.target.checked ? 'present' : 'absent')}
                    />
                  </div>
                  <div className="flex items-center justify-between space-x-2">
                    <Label htmlFor="student3">Student 3</Label>
                    <Input
                      type="checkbox"
                      id="student3"
                      defaultChecked={attendanceRecords.some(record => record.class_id === selectedClass.id && record.student_id === 'student3' && record.status === 'present')}
                      onChange={(e) => handleAttendanceChange(selectedClass.id, 'student3', e.target.checked ? 'present' : 'absent')}
                    />
                  </div>
                  {/* Add more students as needed */}
                </div>
              </div>
            </ScrollArea>
          </div>
        </div>
      )}
    </div>
  );
}

// Default export for backwards compatibility if needed
export default StaffAttendance;
