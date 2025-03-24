
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Check, Star, Calendar, Download, ChevronRight, Eye } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export function SkillProgress() {
  const [selectedStudent, setSelectedStudent] = useState("1");
  const [selectedProgram, setSelectedProgram] = useState("gymnastics");
  
  // Mock data for students
  const students = [
    { id: "1", name: "Emma Johnson", age: 8, programs: ["gymnastics", "dance"] },
    { id: "2", name: "Michael Johnson", age: 10, programs: ["gymnastics"] },
  ];
  
  // Mock data for skill progress
  const skillCategories = {
    gymnastics: [
      {
        id: 1,
        name: "Floor Skills",
        description: "Basic floor exercises and movements",
        totalSkills: 12,
        completedSkills: 8,
        skills: [
          { id: 101, name: "Forward Roll", status: "mastered", date: "2023-04-15", notes: "Excellent form" },
          { id: 102, name: "Backward Roll", status: "mastered", date: "2023-04-22", notes: "Good control" },
          { id: 103, name: "Cartwheel", status: "mastered", date: "2023-05-10", notes: "Straight legs" },
          { id: 104, name: "Handstand", status: "in-progress", date: "2023-05-20", notes: "Needs more balance practice" },
          { id: 105, name: "Round-off", status: "in-progress", date: "2023-06-05", notes: "Working on landing" },
          { id: 106, name: "Bridge", status: "mastered", date: "2023-04-08", notes: "Good flexibility" },
          { id: 107, name: "Handstand Forward Roll", status: "not-started", date: null, notes: "" },
          { id: 108, name: "Back Walkover", status: "not-started", date: null, notes: "" },
        ]
      },
      {
        id: 2,
        name: "Balance Beam",
        description: "Skills performed on the balance beam",
        totalSkills: 10,
        completedSkills: 4,
        skills: [
          { id: 201, name: "Walk Forward", status: "mastered", date: "2023-04-10", notes: "Confident" },
          { id: 202, name: "Walk Backward", status: "mastered", date: "2023-04-15", notes: "Good balance" },
          { id: 203, name: "Releve Turn", status: "mastered", date: "2023-05-01", notes: "Excellent control" },
          { id: 204, name: "Arabesque", status: "mastered", date: "2023-05-12", notes: "Beautiful form" },
          { id: 205, name: "Leap", status: "in-progress", date: "2023-06-01", notes: "Working on height" },
          { id: 206, name: "Side Handstand", status: "not-started", date: null, notes: "" },
        ]
      },
      {
        id: 3,
        name: "Vault",
        description: "Vaulting techniques and skills",
        totalSkills: 8,
        completedSkills: 2,
        skills: [
          { id: 301, name: "Run and Hurdle", status: "mastered", date: "2023-04-20", notes: "Good speed" },
          { id: 302, name: "Straight Jump", status: "mastered", date: "2023-05-05", notes: "Good height" },
          { id: 303, name: "Handstand Flat Back", status: "in-progress", date: "2023-06-10", notes: "Working on body position" },
          { id: 304, name: "Front Handspring", status: "not-started", date: null, notes: "" },
        ]
      }
    ],
    dance: [
      {
        id: 4,
        name: "Ballet Fundamentals",
        description: "Basic ballet positions and movements",
        totalSkills: 10,
        completedSkills: 7,
        skills: [
          { id: 401, name: "First Position", status: "mastered", date: "2023-04-05", notes: "Good turnout" },
          { id: 402, name: "Second Position", status: "mastered", date: "2023-04-08", notes: "Excellent form" },
          { id: 403, name: "Third Position", status: "mastered", date: "2023-04-12", notes: "Great alignment" },
          { id: 404, name: "Fourth Position", status: "mastered", date: "2023-04-18", notes: "Good balance" },
          { id: 405, name: "Fifth Position", status: "mastered", date: "2023-04-25", notes: "Excellent turnout" },
          { id: 406, name: "Plié", status: "mastered", date: "2023-05-02", notes: "Good depth" },
          { id: 407, name: "Relevé", status: "mastered", date: "2023-05-08", notes: "Strong ankles" },
          { id: 408, name: "Arabesque", status: "in-progress", date: "2023-05-15", notes: "Working on leg height" },
          { id: 409, name: "Pirouette", status: "not-started", date: null, notes: "" },
        ]
      }
    ]
  };
  
  // Selected student's skills based on program
  const selectedStudentData = students.find(s => s.id === selectedStudent);
  const programSkills = skillCategories[selectedProgram as keyof typeof skillCategories] || [];
  
  // Progress calculation
  const totalSkills = programSkills.reduce((sum, category) => sum + category.totalSkills, 0);
  const completedSkills = programSkills.reduce((sum, category) => sum + category.completedSkills, 0);
  const progressPercentage = totalSkills > 0 ? Math.round((completedSkills / totalSkills) * 100) : 0;
  
  // State for selected skill to view
  const [selectedSkill, setSelectedSkill] = useState<any>(null);
  const [skillDialogOpen, setSkillDialogOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-4 items-center justify-between">
        <h2 className="text-xl font-semibold">Skill Progress Tracker</h2>
        
        <div className="flex flex-wrap gap-3">
          <Select value={selectedStudent} onValueChange={setSelectedStudent}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select Student" />
            </SelectTrigger>
            <SelectContent>
              {students.map((student) => (
                <SelectItem key={student.id} value={student.id}>
                  {student.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Select 
            value={selectedProgram}
            onValueChange={setSelectedProgram}
            disabled={!selectedStudentData?.programs.length}
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select Program" />
            </SelectTrigger>
            <SelectContent>
              {selectedStudentData?.programs.map((program) => (
                <SelectItem key={program} value={program}>
                  {program.charAt(0).toUpperCase() + program.slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Button variant="outline" className="flex items-center gap-1">
            <Download className="h-4 w-4" />
            Export Report
          </Button>
        </div>
      </div>
      
      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle>{selectedStudentData?.name}'s Progress</CardTitle>
              <CardDescription>
                {selectedProgram.charAt(0).toUpperCase() + selectedProgram.slice(1)} Program
              </CardDescription>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold">{progressPercentage}%</div>
              <div className="text-sm text-muted-foreground">
                {completedSkills} of {totalSkills} skills mastered
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Progress value={progressPercentage} className="h-2" />
        </CardContent>
      </Card>
      
      <div className="grid gap-6 md:grid-cols-2">
        {programSkills.map((category) => (
          <Card key={category.id}>
            <CardHeader>
              <CardTitle>{category.name}</CardTitle>
              <CardDescription>{category.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex justify-between items-center mb-4">
                <span className="text-sm font-medium">
                  {category.completedSkills} of {category.totalSkills} skills mastered
                </span>
                <Progress 
                  value={(category.completedSkills / category.totalSkills) * 100} 
                  className="h-2 w-[60%]" 
                />
              </div>
              
              <ul className="space-y-3">
                {category.skills.map((skill) => (
                  <li key={skill.id} className="flex justify-between items-center py-2 border-b last:border-0">
                    <div className="flex items-center">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center mr-3 ${
                        skill.status === 'mastered' 
                          ? 'bg-green-100 text-green-600' 
                          : skill.status === 'in-progress' 
                            ? 'bg-yellow-100 text-yellow-600'
                            : 'bg-gray-100 text-gray-400'
                      }`}>
                        {skill.status === 'mastered' && <Check className="h-4 w-4" />}
                        {skill.status === 'in-progress' && <Star className="h-4 w-4" />}
                      </div>
                      <div>
                        <p className="font-medium">{skill.name}</p>
                        {skill.date && (
                          <p className="text-xs text-muted-foreground">
                            {new Date(skill.date).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => {
                        setSelectedSkill(skill);
                        setSkillDialogOpen(true);
                      }}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>
      
      {/* Skill Details Dialog */}
      <Dialog open={skillDialogOpen} onOpenChange={setSkillDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Skill Details</DialogTitle>
            <DialogDescription>
              Detailed information about this skill
            </DialogDescription>
          </DialogHeader>
          
          {selectedSkill && (
            <div className="space-y-4 py-2">
              <div className="flex justify-between items-start">
                <h3 className="text-lg font-semibold">{selectedSkill.name}</h3>
                <Badge className={
                  selectedSkill.status === 'mastered' 
                    ? 'bg-green-500' 
                    : selectedSkill.status === 'in-progress' 
                      ? 'bg-yellow-500'
                      : 'bg-gray-500'
                }>
                  {selectedSkill.status === 'mastered' 
                    ? 'Mastered' 
                    : selectedSkill.status === 'in-progress' 
                      ? 'In Progress'
                      : 'Not Started'
                  }
                </Badge>
              </div>
              
              {selectedSkill.date && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  <span>
                    {selectedSkill.status === 'mastered' 
                      ? 'Mastered on ' 
                      : 'Last practiced on '
                    }
                    {new Date(selectedSkill.date).toLocaleDateString()}
                  </span>
                </div>
              )}
              
              {selectedSkill.notes && (
                <div className="p-3 bg-muted rounded-md">
                  <p className="text-sm font-semibold mb-1">Instructor Notes:</p>
                  <p className="text-sm">{selectedSkill.notes}</p>
                </div>
              )}
              
              {/* Video placeholder (would be integrated with actual video in production) */}
              {selectedSkill.status !== 'not-started' && (
                <div className="aspect-video bg-gray-200 rounded-md flex items-center justify-center">
                  <p className="text-muted-foreground">Skill demonstration video</p>
                </div>
              )}
            </div>
          )}
          
          <DialogFooter>
            <Button onClick={() => setSkillDialogOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
