
import React from "react";
import { ClassCard } from "./ClassCard";
import { Skeleton } from "@/components/ui/skeleton";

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
  minAge?: number;
  maxAge?: number;
  registration_fee?: number;
  registration_fee_required?: boolean;
  registration_fee_description?: string;
  enrollment_count?: number;
  payment_plans?: any;
}

interface ClassListProps {
  classes: ClassInfo[];
  loading: boolean;
  onEnroll: (classId: string) => void;
}

export const ClassList = ({
  classes,
  loading,
  onEnroll
}: ClassListProps) => {
  if (loading) {
    return (
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <Skeleton key={i} className="h-[400px]" />
        ))}
      </div>
    );
  }

  if (classes.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground text-lg">No classes available for enrollment.</p>
      </div>
    );
  }

  return (
    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
      {classes.map((cls) => (
        <ClassCard
          key={cls.id}
          classInfo={cls}
          onEnroll={onEnroll}
        />
      ))}
    </div>
  );
};
