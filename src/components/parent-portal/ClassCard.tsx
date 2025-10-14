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
      <CardContent className="p-6">
        {/* Header */}
        <div className="mb-4">
          <h3 className="font-bold text-xl mb-2">{classInfo.name}</h3>
          <Badge variant="secondary" className="mb-2">
            {classInfo.ageRange}
          </Badge>
        </div>

        {/* Details */}
        <div className="space-y-3 mb-4">
          <div className="flex items-center gap-2 text-sm">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <span>{classInfo.schedule}</span>
          </div>

          <div className="flex items-center gap-2 text-sm">
            <User className="h-4 w-4 text-muted-foreground" />
            <span>{classInfo.instructor}</span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm">
              <Users className="h-4 w-4 text-muted-foreground" />
              <span className={getCapacityColor()}>
                {spotsLeft} {spotsLeft === 1 ? 'spot' : 'spots'} left
              </span>
            </div>
          </div>

          <Progress value={enrollmentPercentage} className="h-2" />
        </div>

        {/* Pricing */}
        <div className="border-t pt-4 mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-muted-foreground">Class Fee</span>
            <span className="text-2xl font-bold">
              {classInfo.price > 0 ? `$${classInfo.price.toFixed(2)}` : 'Free'}
            </span>
          </div>
          
          {classInfo.registration_fee_required && classInfo.registration_fee && classInfo.registration_fee > 0 && (
            <div className="flex items-center justify-between text-sm">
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
          size="lg"
          onClick={() => onEnroll(classInfo.id)}
          disabled={spotsLeft === 0}
        >
          {spotsLeft === 0 ? 'Class Full' : 'Enroll Now'}
        </Button>
      </CardContent>
    </Card>
  );
}
