import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, Clock, Users, DollarSign, User } from "lucide-react";
import { Progress } from "@/components/ui/progress";

interface ClassCardProps {
  classInfo: {
    id: string;
    name: string;
    schedule: string;
    instructor: string;
    ageRange: string;
    maxStudents: number;
    price: number;
    enrollment_count?: number;
    registration_fee?: number;
    registration_fee_required?: boolean;
  };
  onEnroll: (classId: string) => void;
}

export function ClassCard({ classInfo, onEnroll }: ClassCardProps) {
  const enrollmentPercentage = classInfo.enrollment_count 
    ? (classInfo.enrollment_count / classInfo.maxStudents) * 100 
    : 0;

  const getCapacityColor = () => {
    if (enrollmentPercentage >= 90) return "text-red-500";
    if (enrollmentPercentage >= 70) return "text-orange-500";
    return "text-green-500";
  };

  const spotsLeft = classInfo.maxStudents - (classInfo.enrollment_count || 0);

  return (
    <Card className="hover:shadow-lg transition-all hover:-translate-y-1">
      <CardContent className="p-4">
        {/* Header */}
        <div className="mb-3">
          <h3 className="font-bold text-base mb-1.5">{classInfo.name}</h3>
          <Badge variant="secondary" className="text-xs">
            {classInfo.ageRange}
          </Badge>
        </div>

        {/* Details */}
        <div className="space-y-2 mb-3">
          <div className="flex items-center gap-2 text-xs">
            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
            <span>{classInfo.schedule}</span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <User className="h-3.5 w-3.5 text-muted-foreground" />
            <span>{classInfo.instructor}</span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs">
              <Users className="h-3.5 w-3.5 text-muted-foreground" />
              <span className={getCapacityColor()}>
                {spotsLeft} {spotsLeft === 1 ? 'spot' : 'spots'} left
              </span>
            </div>
          </div>

          <Progress value={enrollmentPercentage} className="h-1.5" />
        </div>

        {/* Pricing */}
        <div className="border-t pt-3 mb-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs text-muted-foreground">Class Fee</span>
            <span className="text-lg font-bold">
              {classInfo.price > 0 ? `$${classInfo.price.toFixed(2)}` : 'Free'}
            </span>
          </div>
          
          {classInfo.registration_fee_required && classInfo.registration_fee && classInfo.registration_fee > 0 && (
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Registration Fee (one-time)</span>
              <span className="text-orange-600 font-medium">
                ${classInfo.registration_fee.toFixed(2)}
              </span>
            </div>
          )}
        </div>

        {/* Action Button */}
        <Button
          className="w-full"
          size="sm"
          onClick={() => onEnroll(classInfo.id)}
          disabled={spotsLeft === 0}
        >
          {spotsLeft === 0 ? 'Class Full' : 'Enroll Now'}
        </Button>
      </CardContent>
    </Card>
  );
}
