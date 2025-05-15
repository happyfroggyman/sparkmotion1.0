
import React from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatTime } from "@/utils/enrollment";
import { Button } from "@/components/ui/button";
import { ShoppingCart } from "lucide-react";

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

interface ClassListProps {
  classes: ClassInfo[];
  loading: boolean;
  selectedClassIds: string[];
  onToggleSelection: (classId: string) => void;
  onAddToCart: (classId: string) => void;
}

export const ClassList = ({
  classes,
  loading,
  selectedClassIds,
  onToggleSelection,
  onAddToCart
}: ClassListProps) => {
  if (loading) {
    return (
      <div className="flex justify-center py-6">
        <div className="animate-spin h-6 w-6 border-4 border-primary border-t-transparent rounded-full"></div>
      </div>
    );
  }

  if (classes.length === 0) {
    return <p className="text-muted-foreground">No classes available for enrollment.</p>;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-12"></TableHead>
          <TableHead>Class Name</TableHead>
          <TableHead>Schedule</TableHead>
          <TableHead>Instructor</TableHead>
          <TableHead>Capacity</TableHead>
          <TableHead></TableHead>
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
                onChange={() => onToggleSelection(cls.id)}
                onClick={(e) => e.stopPropagation()}
              />
            </TableCell>
            <TableCell onClick={() => onToggleSelection(cls.id)}>
              {cls.name}
            </TableCell>
            <TableCell onClick={() => onToggleSelection(cls.id)}>
              {cls.schedule}
            </TableCell>
            <TableCell onClick={() => onToggleSelection(cls.id)}>
              {cls.instructor}
            </TableCell>
            <TableCell onClick={() => onToggleSelection(cls.id)}>
              {cls.maxStudents} students
            </TableCell>
            <TableCell>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={(e) => {
                  e.stopPropagation();
                  onAddToCart(cls.id);
                }}
              >
                <ShoppingCart className="h-4 w-4 mr-2" />
                Add to Cart
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};
