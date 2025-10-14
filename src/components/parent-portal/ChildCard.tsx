import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GraduationCap, TrendingUp, Calendar } from "lucide-react";
import { Progress } from "@/components/ui/progress";

interface ChildCardProps {
  student: {
    id: string;
    first_name: string;
    last_name: string;
    avatar_url?: string;
    date_of_birth?: string;
    skill_level?: string;
    activeEnrollmentsCount: number;
  };
  onEnroll: () => void;
  onViewProgress: () => void;
}

export function ChildCard({ student, onEnroll, onViewProgress }: ChildCardProps) {
  const getInitials = () => {
    return `${student.first_name.charAt(0)}${student.last_name.charAt(0)}`.toUpperCase();
  };

  const calculateAge = () => {
    if (!student.date_of_birth) return null;
    const dob = new Date(student.date_of_birth);
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
      age--;
    }
    return age;
  };

  const age = calculateAge();

  const getSkillLevelColor = (level?: string) => {
    switch (level?.toLowerCase()) {
      case 'beginner': return 'default';
      case 'intermediate': return 'secondary';
      case 'advanced': return 'outline';
      default: return 'default';
    }
  };

  return (
    <Card className="hover:shadow-lg transition-all hover:-translate-y-1">
      <CardContent className="p-6">
        <div className="flex items-start gap-4 mb-4">
          <Avatar className="h-16 w-16">
            <AvatarImage src={student.avatar_url} alt={`${student.first_name} ${student.last_name}`} />
            <AvatarFallback className="text-lg">{getInitials()}</AvatarFallback>
          </Avatar>
          
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-lg truncate">
              {student.first_name} {student.last_name}
            </h3>
            {age && (
              <p className="text-sm text-muted-foreground">{age} years old</p>
            )}
            {student.skill_level && (
              <Badge variant={getSkillLevelColor(student.skill_level)} className="mt-1">
                {student.skill_level}
              </Badge>
            )}
          </div>
        </div>

        <div className="space-y-3 mb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">Active Classes</span>
            </div>
            <span className="font-semibold">{student.activeEnrollmentsCount}</span>
          </div>
          
          {student.activeEnrollmentsCount > 0 && (
            <div>
              <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                <span>Capacity</span>
                <span>{student.activeEnrollmentsCount}/10</span>
              </div>
              <Progress 
                value={(student.activeEnrollmentsCount / 10) * 100} 
                className="h-2"
              />
            </div>
          )}
        </div>

        <div className="flex gap-2">
          <Button
            variant="default"
            size="sm"
            className="flex-1"
            onClick={onEnroll}
          >
            <GraduationCap className="h-4 w-4 mr-1" />
            Enroll
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={onViewProgress}
          >
            <TrendingUp className="h-4 w-4 mr-1" />
            Progress
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
