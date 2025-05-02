
import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from 'date-fns';
import { Class } from '@/types/Class';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Link } from 'react-router-dom';

interface DayClassesDialogProps {
  isOpen: boolean;
  onClose: () => void;
  date: Date | null;
  classes: Class[];
}

export const DayClassesDialog: React.FC<DayClassesDialogProps> = ({ 
  isOpen, 
  onClose, 
  date, 
  classes 
}) => {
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
          {sortedClasses.length === 0 ? (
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
                    <TableCell>{cls.instructor}</TableCell>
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
