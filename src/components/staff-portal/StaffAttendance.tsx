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
import { formatClassDisplay } from '@/utils/classUtils';
import { getEnrolledStudents } from '@/utils/attendanceUtils';

import { Class } from '@/types/Class';
import { AttendanceRecord } from '@/types/Attendance';

export function StaffAttendance() {
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [selectedClass, setSelectedClass] = useState<Class | null>(null);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const { profile: staff } = useAuth();
  const [open, setOpen] = React.useState(false)

  const { data: classes } = useQuery({
    queryKey: ['staff-classes', staff?.id],
    queryFn: async () => {
      if (!staff?.id) {
        console.log('No staff ID available');
        return [];
      }

      console.log('Fetching classes for staff ID:', staff.id);
      const { data: result, error } = await supabase
        .from('classes')
        .select('*')
        .eq('instructor', staff.id);

      console.log('Classes query result:', { result, error });

      if (error) {
        console.error('Error fetching classes:', error);
        throw error;
      }

      return result as Class[];
    },
  });

  const { data: enrolledStudents, isLoading: enrolledLoading, error: enrolledError } = useQuery({
    queryKey: ['enrolledStudents', selectedClass?.id],
    queryFn: () => getEnrolledStudents(supabase, selectedClass?.id || ''),
    enabled: !!selectedClass?.id,
  });

  // Show error toast if enrolled students fetch fails
  useEffect(() => {
    if (enrolledError) {
      toast({
        title: "Error",
        description: "Failed to fetch enrolled students",
        variant: "destructive"
      });
    }
  }, [enrolledError]);

  const isPresent = (studentId: string) => {
    if (!date || !selectedClass?.id) return false;
    const formattedDate = format(date, 'yyyy-MM-dd');
    const record = attendanceRecords.find(
      r => r.student_id === studentId && r.class_id === selectedClass.id && r.date === formattedDate
    );
    return record ? record.status === 'present' : false;
  };

  useEffect(() => {
    const fetchAttendance = async () => {
      if (!staff?.id || !date || !selectedClass?.id) return;

      const formattedDate = format(date, 'yyyy-MM-dd');

      try {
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
      const existingRecord = attendanceRecords.find(
        (record) => record.class_id === classId && record.student_id === studentId && record.date === formattedDate
      );

      if (existingRecord) {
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
        const { data, error } = await supabase
          .from('attendance')
          .insert([
            {
              class_id: classId,
              student_id: studentId,
              date: formattedDate,
              status,
              gym_id: staff?.gym_id,
              present: status === 'present',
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
                    {formatClassDisplay(selectedClass)}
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
                        {formatClassDisplay(cls)}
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

      {selectedClass && date && (
        <div className="rounded-md border">
          <div className="grid gap-4 p-4">
            <div className="space-y-2">
              <h2 className="text-lg font-medium tracking-tight">
                Mark Attendance for {formatClassDisplay(selectedClass)} on {format(date, 'PPP')}
              </h2>
              <p className="text-sm text-muted-foreground">
                Select the students who are present for the class.
              </p>
            </div>
            <Separator />
            <ScrollArea className="h-[200px] w-full rounded-md border">
              <div className="p-4">
                {enrolledLoading ? (
                  <div className="text-center py-4 text-muted-foreground">
                    Loading enrolled students...
                  </div>
                ) : enrolledStudents && enrolledStudents.length > 0 ? (
                  <div className="space-y-4">
                    {enrolledStudents.map((student) => (
                      <div key={student.id} className="flex items-center justify-between space-x-2">
                        <Label htmlFor={student.id}>{student.name}</Label>
                        <Input
                          type="checkbox"
                          id={student.id}
                          checked={isPresent(student.id)}
                          onChange={(e) => handleAttendanceChange(selectedClass.id, student.id, e.target.checked ? 'present' : 'absent')}
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-4 text-muted-foreground">
                    No students enrolled in this class
                  </div>
                )}
              </div>
            </ScrollArea>
          </div>
        </div>
      )}
    </div>
  );
}

export default StaffAttendance;
