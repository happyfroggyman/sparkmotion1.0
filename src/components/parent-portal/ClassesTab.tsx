
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate, formatTime } from "@/utils/enrollment";
import { PlusCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface ClassInfo {
  id: string;
  name: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  instructor: string;
  schedule: string;
  maxStudents: number;
}

export function ClassesTab() {
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>([]);
  const { profile } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchClasses = async () => {
      if (!profile?.gym_id) return;

      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('classes')
          .select('id, name, day_of_week, start_time, end_time, instructor, max_students')
          .eq('gym_id', profile.gym_id);
          
        if (error) throw error;
        
        // Transform the data into the format we need
        const formattedClasses = data.map(cls => {
          // Format the class schedule
          const schedule = cls.day_of_week ? 
            `${cls.day_of_week}s, ${formatTime(cls.start_time)} - ${formatTime(cls.end_time)}` : 
            'Schedule not available';
          
          return {
            id: cls.id,
            name: cls.name || 'Unnamed Class',
            dayOfWeek: cls.day_of_week,
            startTime: cls.start_time,
            endTime: cls.end_time,
            instructor: cls.instructor || 'Not assigned',
            schedule,
            maxStudents: cls.max_students || 0
          };
        });
        
        setClasses(formattedClasses);
      } catch (error: any) {
        console.error('Error fetching classes:', error.message);
        toast({
          title: "Error",
          description: "Failed to fetch classes. Please try again.",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    };
    
    fetchClasses();
  }, [profile?.gym_id, toast]);

  const toggleClassSelection = (classId: string) => {
    setSelectedClassIds(prev => {
      if (prev.includes(classId)) {
        return prev.filter(id => id !== classId);
      } else {
        return [...prev, classId];
      }
    });
  };

  const handleEnrollment = () => {
    if (selectedClassIds.length === 0) {
      toast({
        title: "No Classes Selected",
        description: "Please select at least one class to enroll in.",
        variant: "destructive"
      });
      return;
    }

    // Navigate to checkout with selected class IDs
    navigate('/checkout', { 
      state: { 
        cartItems: selectedClassIds.map(id => {
          const classInfo = classes.find(c => c.id === id);
          return {
            id,
            type: 'class',
            name: classInfo?.name || 'Unknown Class',
            price: 0 // Price would be set based on your business logic
          };
        }) 
      } 
    });
  };

  if (loading) {
    return (
      <div className="flex justify-center py-6">
        <div className="animate-spin h-6 w-6 border-4 border-primary border-t-transparent rounded-full"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Available Classes & Events</CardTitle>
          <Button 
            onClick={handleEnrollment} 
            disabled={selectedClassIds.length === 0}
            className="flex items-center gap-2"
          >
            <PlusCircle className="h-4 w-4" />
            Enroll in Selected Classes
          </Button>
        </CardHeader>
        <CardContent>
          {classes.length === 0 ? (
            <p className="text-muted-foreground">No classes or events available for enrollment.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12"></TableHead>
                  <TableHead>Class/Event Name</TableHead>
                  <TableHead>Schedule</TableHead>
                  <TableHead>Instructor</TableHead>
                  <TableHead>Capacity</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {classes.map((cls) => (
                  <TableRow key={cls.id} className="cursor-pointer hover:bg-muted/50">
                    <TableCell>
                      <input
                        type="checkbox"
                        className="rounded border-gray-300"
                        checked={selectedClassIds.includes(cls.id)}
                        onChange={() => toggleClassSelection(cls.id)}
                        onClick={(e) => e.stopPropagation()}
                      />
                    </TableCell>
                    <TableCell onClick={() => toggleClassSelection(cls.id)}>
                      {cls.name}
                    </TableCell>
                    <TableCell onClick={() => toggleClassSelection(cls.id)}>
                      {cls.schedule}
                    </TableCell>
                    <TableCell onClick={() => toggleClassSelection(cls.id)}>
                      {cls.instructor}
                    </TableCell>
                    <TableCell onClick={() => toggleClassSelection(cls.id)}>
                      {cls.maxStudents} students
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
