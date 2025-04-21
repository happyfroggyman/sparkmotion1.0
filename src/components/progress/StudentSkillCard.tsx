
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Check, Star, Target, TrendingUp, Edit } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { Slider } from "@/components/ui/slider";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

type Skill = {
  id: string;
  name: string;
  level: number;
  milestone: string;
  notes?: string;
};

type Student = {
  id: string;
  first_name: string;
  last_name: string;
  avatar?: string;
  skills?: Skill[];
  is_active: boolean;
};

interface StudentSkillCardProps {
  student: Student;
  isSelected: boolean;
  onSelect: () => void;
  onUpdateSkill: (studentId: string, skillId: string, newLevel: number) => Promise<void>;
}

export function StudentSkillCard({ student, isSelected, onSelect, onUpdateSkill }: StudentSkillCardProps) {
  const [editingSkill, setEditingSkill] = useState<Skill | null>(null);
  const [newLevel, setNewLevel] = useState(0);
  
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
    if (level < 4) return 'bg-blue-500';
    if (level < 7) return 'bg-yellow-500';
    return 'bg-purple-500';
  };

  const handleEditSkill = (skill: Skill) => {
    setEditingSkill(skill);
    setNewLevel(skill.level);
  };

  const handleSaveSkill = async () => {
    if (editingSkill) {
      await onUpdateSkill(student.id, editingSkill.id, newLevel);
      setEditingSkill(null);
    }
  };

  const hasSkills = student.skills && student.skills.length > 0;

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
            src={student.avatar || "/placeholder.svg"} 
            alt={`${student.first_name} ${student.last_name}`}
            className="w-full h-full object-cover"
          />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-medium text-lg">{student.first_name} {student.last_name}</h3>
            <Badge 
              variant="outline" 
              className={cn(
                "text-xs", 
                student.is_active 
                  ? "bg-green-50 text-green-700 border-green-200" 
                  : "bg-gray-50 text-gray-700 border-gray-200"
              )}
            >
              {student.is_active ? "Active" : "Inactive"}
            </Badge>
          </div>
          <p className="text-muted-foreground text-sm">{hasSkills ? student.skills?.length : 0} tracked skills</p>
        </div>
      </CardHeader>
      <CardContent className="p-4">
        {hasSkills ? (
          <div className="space-y-3 mt-2">
            {student.skills?.map((skill) => (
              <div key={skill.id} className="space-y-1">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">{skill.name}</span>
                  <div className="flex items-center gap-1">
                    <span 
                      className={cn(
                        "text-xs py-1 px-2 rounded-full",
                        getMilestoneColor(skill.milestone)
                      )}
                    >
                      {skill.milestone}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEditSkill(skill);
                      }}
                    >
                      <Edit className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Progress 
                    value={skill.level * 10} 
                    className="h-2"
                    indicatorClassName={getProgressColor(skill.level)}
                  />
                  <span className="text-xs font-medium">{skill.level}/10</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-6 text-center text-muted-foreground">
            No skills tracked yet
          </div>
        )}
        
        <div className="mt-4 pt-4 border-t flex items-center justify-between">
          <div className="flex items-center text-sm text-muted-foreground">
            <Target className="h-4 w-4 mr-1" />
            <span>Progress tracking</span>
          </div>
          {hasSkills && (
            <div className="flex items-center text-sm text-green-600">
              <TrendingUp className="h-4 w-4 mr-1" />
              <span>Active</span>
            </div>
          )}
        </div>
      </CardContent>

      {/* Edit Skill Dialog */}
      <Dialog open={!!editingSkill} onOpenChange={(open) => !open && setEditingSkill(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Skill Level</DialogTitle>
          </DialogHeader>
          
          {editingSkill && (
            <div className="py-4 space-y-4">
              <div className="flex justify-between">
                <span className="font-medium">{editingSkill.name}</span>
                <span className="text-muted-foreground">Current: {editingSkill.level}/10</span>
              </div>
              
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span>Beginner</span>
                  <span>Advanced</span>
                </div>
                <Slider
                  value={[newLevel]}
                  min={1}
                  max={10}
                  step={1}
                  onValueChange={(value) => setNewLevel(value[0])}
                />
                <div className="text-center font-medium text-lg mt-2">
                  {newLevel}/10
                </div>
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingSkill(null)}>Cancel</Button>
            <Button onClick={handleSaveSkill}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
