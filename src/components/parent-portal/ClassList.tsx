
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
  ageRange: string;
  price: number;
  registration_fee?: number;
  registration_fee_required?: boolean;
  registration_fee_description?: string;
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
    return <p className="text-muted-foreground">No classes available for enrollment.</p>;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Class Name</TableHead>
          <TableHead>Schedule</TableHead>
          <TableHead>Instructor</TableHead>
          <TableHead>Age Range</TableHead>
          <TableHead>Capacity</TableHead>
          <TableHead>Price</TableHead>
          <TableHead>Registration Fee</TableHead>
          <TableHead></TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {classes.map((cls) => (
          <TableRow key={cls.id} className="hover:bg-muted/50">
            <TableCell>
              {cls.name}
            </TableCell>
            <TableCell>
              {cls.schedule}
            </TableCell>
            <TableCell>
              {cls.instructor}
            </TableCell>
            <TableCell>
              <span className="text-sm font-medium text-muted-foreground">
                {cls.ageRange}
              </span>
            </TableCell>
            <TableCell>
              {cls.maxStudents} students
            </TableCell>
            <TableCell>
              <span className="font-medium">
                {cls.price > 0 ? `$${cls.price.toFixed(2)}` : 'Free'}
              </span>
            </TableCell>
            <TableCell>
              {cls.registration_fee_required && cls.registration_fee && cls.registration_fee > 0 ? (
                <div className="space-y-1">
                  <span className="font-medium text-orange-600">
                    ${cls.registration_fee.toFixed(2)}
                  </span>
                  {cls.registration_fee_description && (
                    <p className="text-xs text-muted-foreground">
                      {cls.registration_fee_description}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    One-time fee
                  </p>
                </div>
              ) : (
                <span className="text-sm text-muted-foreground">None</span>
              )}
            </TableCell>
            <TableCell>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => onAddToCart(cls.id)}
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
