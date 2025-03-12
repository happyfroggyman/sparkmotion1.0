
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Check, Star, Target, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

type Skill = {
  name: string;
  level: number;
  milestone: string;
};

type Student = {
  id: string;
  name: string;
  avatar: string;
  skills: Skill[];
};

interface StudentSkillCardProps {
  student: Student;
  isSelected: boolean;
  onSelect: () => void;
}

export function StudentSkillCard({ student, isSelected, onSelect }: StudentSkillCardProps) {
  const getMilestoneColor = (milestone: string) => {
    switch (milestone.toLowerCase()) {
      case 'beginner': return 'bg-blue-100 text-blue-700';
      case 'intermediate': return 'bg-yellow-100 text-yellow-700';
      case 'advanced': return 'bg-purple-100 text-purple-700';
      case 'expert': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };
  
  const getProgressColor = (level: number) => {
    if (level < 30) return 'bg-blue-500';
    if (level < 60) return 'bg-yellow-500';
    if (level < 85) return 'bg-purple-500';
    return 'bg-red-500';
  };

  return (
    <Card 
      className={cn(
        "cursor-pointer transition-all hover:shadow-md overflow-hidden",
        isSelected && "ring-2 ring-primary"
      )}
      onClick={onSelect}
    >
      <CardHeader className="p-4 pb-0 flex flex-row items-center gap-4">
        <div className="w-12 h-12 rounded-full overflow-hidden bg-muted flex items-center justify-center">
          <img 
            src={student.avatar} 
            alt={student.name}
            className="w-full h-full object-cover"
          />
        </div>
        <div>
          <h3 className="font-medium text-lg">{student.name}</h3>
          <p className="text-muted-foreground text-sm">{student.skills.length} tracked skills</p>
        </div>
      </CardHeader>
      <CardContent className="p-4">
        <div className="space-y-3 mt-2">
          {student.skills.map((skill, index) => (
            <div key={index} className="space-y-1">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">{skill.name}</span>
                <span 
                  className={cn(
                    "text-xs py-1 px-2 rounded-full",
                    getMilestoneColor(skill.milestone)
                  )}
                >
                  {skill.milestone}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Progress 
                  value={skill.level} 
                  className="h-2"
                  indicatorClassName={getProgressColor(skill.level)}
                />
                <span className="text-xs font-medium">{skill.level}%</span>
              </div>
            </div>
          ))}
        </div>
        
        <div className="mt-4 pt-4 border-t flex items-center justify-between">
          <div className="flex items-center text-sm text-muted-foreground">
            <Target className="h-4 w-4 mr-1" />
            <span>Last updated 3 days ago</span>
          </div>
          <div className="flex items-center text-sm text-green-600">
            <TrendingUp className="h-4 w-4 mr-1" />
            <span>+12%</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
