import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from 'date-fns';
import { Class } from '@/types/Class';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';

interface DayClassesDialogProps {
  isOpen: boolean;
  onClose: () => void;
  date: Date | null;
  classes: Class[];
}

interface InstructorMap {
  [key: string]: string;
}

export const DayClassesDialog: React.FC<DayClassesDialogProps> = ({ 
  isOpen, 
  onClose, 
  date, 
  classes 
}) => {
  const [instructorNames, setInstructorNames] = useState<InstructorMap>({});
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    const fetchInstructorNames = async () => {
      if (!isOpen || classes.length === 0) return;
      
      setLoading(true);
      
      try {
        // Get unique instructor IDs
        const instructorIds = [...new Set(classes.map(cls => cls.instructor))];
        
        // Filter out IDs that are not UUIDs
        const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        const validInstructorIds = instructorIds.filter(id => uuidPattern.test(id));
        
        if (validInstructorIds.length > 0) {
          const { data, error } = await supabase
            .from('users')
            .select('id, first_name, last_name')
            .in('id', validInstructorIds);
          
          if (error) {
            console.error('Error fetching instructor names:', error);
            return;
          }
          
          const instructorMap: InstructorMap = {};
          data.forEach(user => {
            instructorMap[user.id] = `${user.first_name} ${user.last_name}`;
          });
          
          setInstructorNames(instructorMap);
        }
      } catch (error) {
        console.error('Error in fetchInstructorNames:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchInstructorNames();
  }, [isOpen, classes]);

  if (!date) return null;

  const formatTime = (timeString: string) => {
    try {
      const [hours, minutes] = timeString.split(':');
      return new Date(0, 0, 0, parseInt(hours), parseInt(minutes)).toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      });
    } catch (e) {
      return timeString;
    }
  };

  const formattedDate = format(date, 'MMMM d, yyyy');

  // Get instructor name or fallback to the raw value
  const getInstructorName = (instructorId: string) => {
    // If it's a UUID and we have a name for it, return the name
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (uuidPattern.test(instructorId) && instructorNames[instructorId]) {
      return instructorNames[instructorId];
    }
    
    // Otherwise return the original value (might be a name already)
    return instructorId;
  };

  // Helper to sort classes by start time
  const sortedClasses = [...classes].sort((a, b) => {
    return a.start_time.localeCompare(b.start_time);
  });

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md md:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Classes for {formattedDate}</DialogTitle>
        </DialogHeader>
        
        <ScrollArea className="h-[60vh] md:h-[50vh]">
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin h-6 w-6 border-4 border-primary border-t-transparent rounded-full"></div>
            </div>
          ) : sortedClasses.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">No classes scheduled for this day.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Class Name</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Instructor</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedClasses.map((cls) => (
                  <TableRow key={cls.id}>
                    <TableCell className="font-medium">{cls.name}</TableCell>
                    <TableCell>
                      {formatTime(cls.start_time)} - {formatTime(cls.end_time)}
                      {cls.is_recurring && (
                        <Badge variant="outline" className="ml-2">Recurring</Badge>
                      )}
                    </TableCell>
                    <TableCell>{getInstructorName(cls.instructor)}</TableCell>
                    <TableCell>
                      <Button size="sm" variant="outline" asChild>
                        <Link to={`/classes/${cls.id}/students`}>
                          View Students
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </ScrollArea>
        
        <DialogFooter>
          <Button onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
