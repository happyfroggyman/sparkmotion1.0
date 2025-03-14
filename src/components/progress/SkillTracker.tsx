
import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Check, Plus, Search, Target, Award, ListChecks } from "lucide-react";
import { StudentSkillCard } from "./StudentSkillCard";
import { AddSkillDialog } from "./AddSkillDialog";
import { useToast } from "@/components/ui/use-toast";

// Mock data for skills tracking
const MOCK_STUDENTS = [
  {
    id: "1",
    name: "Emma Johnson",
    avatar: "/placeholder.svg",
    skills: [
      { name: "Front Squat", level: 80, milestone: "Advanced" },
      { name: "Bench Press", level: 65, milestone: "Intermediate" },
      { name: "Pull-ups", level: 50, milestone: "Intermediate" },
    ]
  },
  {
    id: "2",
    name: "Michael Chen",
    avatar: "/placeholder.svg",
    skills: [
      { name: "Deadlift", level: 90, milestone: "Expert" },
      { name: "Box Jump", level: 75, milestone: "Advanced" },
      { name: "Kettlebell Swing", level: 60, milestone: "Intermediate" },
    ]
  },
  {
    id: "3",
    name: "Sophia Rodriguez",
    avatar: "/placeholder.svg",
    skills: [
      { name: "Rope Climb", level: 40, milestone: "Beginner" },
      { name: "Handstand", level: 30, milestone: "Beginner" },
      { name: "Burpee", level: 85, milestone: "Advanced" },
    ]
  }
];

export function SkillTracker() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);
  const [isAddSkillOpen, setIsAddSkillOpen] = useState(false);
  const [students, setStudents] = useState(MOCK_STUDENTS);
  const { toast } = useToast();
  
  // Filter students based on search query
  const filteredStudents = students.filter(student => 
    student.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAddSkill = (newSkill: { name: string; level: number; milestone: string }) => {
    // For demo purposes, we'll add the skill to the selected student
    // or the first student if none is selected
    const targetStudentId = selectedStudent || students[0].id;
    
    setStudents(prevStudents => 
      prevStudents.map(student => {
        if (student.id === targetStudentId) {
          // Check if skill with the same name already exists
          const skillExists = student.skills.some(
            skill => skill.name.toLowerCase() === newSkill.name.toLowerCase()
          );
          
          if (skillExists) {
            toast({
              title: "Skill already exists",
              description: `${newSkill.name} is already tracked for ${student.name}`,
              variant: "destructive"
            });
            return student;
          }
          
          // Add new skill to the student
          const updatedSkills = [...student.skills, newSkill];
          
          toast({
            title: "Skill added successfully",
            description: `${newSkill.name} has been added to ${student.name}'s skill list`
          });
          
          return { ...student, skills: updatedSkills };
        }
        return student;
      })
    );
  };
  
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search students..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        
        <Button 
          className="w-full sm:w-auto" 
          onClick={() => setIsAddSkillOpen(true)}
        >
          <Plus className="mr-2 h-4 w-4" />
          Add New Skill
        </Button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredStudents.map(student => (
          <StudentSkillCard 
            key={student.id} 
            student={student} 
            isSelected={selectedStudent === student.id}
            onSelect={() => setSelectedStudent(student.id === selectedStudent ? null : student.id)}
          />
        ))}
      </div>
      
      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-l-4 border-l-green-500">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="bg-green-100 text-green-700 p-3 rounded-full">
              <Award className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Total Skills</p>
              <p className="text-2xl font-bold">27</p>
            </div>
          </CardContent>
        </Card>
        
        <Card className="border-l-4 border-l-blue-500">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="bg-blue-100 text-blue-700 p-3 rounded-full">
              <Target className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Milestones Reached</p>
              <p className="text-2xl font-bold">14</p>
            </div>
          </CardContent>
        </Card>
        
        <Card className="border-l-4 border-l-purple-500">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="bg-purple-100 text-purple-700 p-3 rounded-full">
              <ListChecks className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Assessments Completed</p>
              <p className="text-2xl font-bold">32</p>
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Add Skill Dialog */}
      <AddSkillDialog 
        open={isAddSkillOpen}
        onOpenChange={setIsAddSkillOpen}
        onAddSkill={handleAddSkill}
      />
    </div>
  );
}
