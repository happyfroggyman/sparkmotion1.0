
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
  onAddToCart: (classId: string) => void;
}

export const ClassList = ({
  classes,
  loading,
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
    return <p className="text-slate-300">No classes available for enrollment.</p>;
  }

  return (
    <div className="bg-slate-800/50 border border-slate-700 rounded-lg overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="border-slate-700 hover:bg-slate-700/50">
            <TableHead className="text-slate-300">Class Name</TableHead>
            <TableHead className="text-slate-300">Schedule</TableHead>
            <TableHead className="text-slate-300">Instructor</TableHead>
            <TableHead className="text-slate-300">Capacity</TableHead>
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {classes.map((cls) => (
            <TableRow key={cls.id} className="hover:bg-slate-700/50 border-slate-700">
              <TableCell className="text-white">
                {cls.name}
              </TableCell>
              <TableCell className="text-slate-300">
                {cls.schedule}
              </TableCell>
              <TableCell className="text-slate-300">
                {cls.instructor}
              </TableCell>
              <TableCell className="text-slate-300">
                {cls.maxStudents} students
              </TableCell>
              <TableCell>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => onAddToCart(cls.id)}
                  className="text-purple-400 hover:text-purple-300 hover:bg-slate-700/50"
                >
                  <ShoppingCart className="h-4 w-4 mr-2" />
                  Add to Cart
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};
