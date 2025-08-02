
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Check, Plus, Search, Target, Award, ListChecks, Loader2, AlertCircle, Filter, Users } from "lucide-react";
import { StudentSkillCard } from "./StudentSkillCard";
import { AddSkillDialog } from "./AddSkillDialog";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

interface Student {
  id: string;
  first_name: string;
  last_name: string;
  avatar?: string;
  skills?: Skill[];
  is_active: boolean;
}

interface Skill {
  id: string;
  name: string;
  level: number;
  milestone: string;
  notes?: string;
}

export function SkillTracker() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);
  const [isAddSkillOpen, setIsAddSkillOpen] = useState(false);
  const [students, setStudents] = useState<Student[]>([]);
  const [skills, setSkills] = useState<any[]>([]);
  const [studentSkills, setStudentSkills] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const { toast } = useToast();
  const { profile } = useAuth();

  // Fetch students and skills from Supabase
  useEffect(() => {
    const fetchData = async () => {
      if (!profile?.gym_id) {
        setError("Unable to fetch data. No gym associated with your account.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);

        // Fetch students with active status
        const { data: studentsData, error: studentsError } = await supabase
          .from('students')
          .select('id, first_name, last_name')
          .eq('gym_id', profile.gym_id);

        if (studentsError) throw studentsError;

        // Fetch enrollments to determine active status
        const currentDate = new Date().toISOString().split('T')[0];
        const { data: enrollmentsData, error: enrollmentsError } = await supabase
          .from('enrollments')
          .select('student_id, class_id');

        if (enrollmentsError) throw enrollmentsError;

        // Determine active/inactive status for each student
        const studentMap = new Map();
        studentsData?.forEach(student => {
          // A student is active if they have at least one enrollment
          const isActive = enrollmentsData?.some(enrollment => enrollment.student_id === student.id) || false;
          studentMap.set(student.id, {
            ...student,
            is_active: isActive,
            avatar: "/placeholder.svg"
          });
        });

        // Fetch skills
        const { data: skillsData, error: skillsError } = await supabase
          .from('skills')
          .select('id, name, description')
          .eq('gym_id', profile.gym_id);

        if (skillsError) throw skillsError;

        // Fetch student skills
        const { data: studentSkillsData, error: studentSkillsError } = await supabase
          .from('student_skills')
          .select('id, student_id, skill_id, level, notes, updated_at');

        if (studentSkillsError) throw studentSkillsError;

        // Process data to create a structured format
        const processedStudents = studentsData?.map(student => {
          const studentSkillsFiltered = studentSkillsData?.filter(
            skill => skill.student_id === student.id
          ) || [];

          const processedSkills = studentSkillsFiltered.map(studentSkill => {
            const skillInfo = skillsData?.find(s => s.id === studentSkill.skill_id);
            
            return {
              id: studentSkill.skill_id,
              name: skillInfo?.name || 'Unknown Skill',
              level: studentSkill.level,
              milestone: getMilestoneFromLevel(studentSkill.level),
              notes: studentSkill.notes
            };
          });

          return {
            ...student,
            avatar: "/placeholder.svg",
            skills: processedSkills,
            is_active: studentMap.get(student.id)?.is_active || false
          };
        });

        setStudents(processedStudents || []);
        setSkills(skillsData || []);
        setStudentSkills(studentSkillsData || []);
      } catch (err) {
        console.error('Error fetching data:', err);
        setError('Failed to load data. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [profile?.gym_id]);

  // Filter students based on search query and active status
  const filteredStudents = students.filter(student => {
    const matchesSearch = (
      student.first_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.last_name.toLowerCase().includes(searchQuery.toLowerCase())
    );
    
    if (filterStatus === 'all') return matchesSearch;
    return matchesSearch && (filterStatus === 'active' ? student.is_active : !student.is_active);
  });

  const getMilestoneFromLevel = (level: number): string => {
    if (level >= 8) return "Advanced";
    if (level >= 5) return "Intermediate";
    return "Beginner";
  };

  const handleAddSkill = async (newSkill: { name: string; level: number; milestone: string; description?: string }) => {
    if (!profile?.gym_id) {
      toast({
        title: "Error",
        description: "No gym associated with your account",
        variant: "destructive"
      });
      return;
    }

    try {
      // First check if skill exists
      const { data: existingSkills, error: checkError } = await supabase
        .from('skills')
        .select('id')
        .eq('name', newSkill.name)
        .eq('gym_id', profile.gym_id);

      if (checkError) throw checkError;

      let skillId;

      // If skill doesn't exist, create it
      if (!existingSkills || existingSkills.length === 0) {
        const { data: skillData, error: skillError } = await supabase
          .from('skills')
          .insert({
            name: newSkill.name,
            level: newSkill.milestone.toLowerCase(), // Convert milestone to level string
            description: newSkill.description || `${newSkill.name} skill`,
            gym_id: profile.gym_id
          })
          .select();

        if (skillError) throw skillError;
        skillId = skillData?.[0]?.id;
      } else {
        skillId = existingSkills[0].id;
      }

      // For demo purposes, we'll add the skill to the selected student
      // or the first student if none is selected
      const targetStudentId = selectedStudent || students[0]?.id;
      
      if (!targetStudentId) {
        toast({
          title: "No student selected",
          description: "Please select a student first",
          variant: "destructive"
        });
        return;
      }

      // Check if student already has this skill
      const existingStudentSkill = studentSkills.find(
        skill => skill.student_id === targetStudentId && skill.skill_id === skillId
      );

      if (existingStudentSkill) {
        toast({
          title: "Skill already exists",
          description: `${newSkill.name} is already tracked for this student`,
          variant: "destructive"
        });
        return;
      }

      // Add skill to student
      const { data: studentSkillData, error: studentSkillError } = await supabase
        .from('student_skills')
        .insert({
          student_id: targetStudentId,
          skill_id: skillId,
          level: newSkill.level,
          notes: ""
        })
        .select();

      if (studentSkillError) throw studentSkillError;

      // Update local state
      const studentIndex = students.findIndex(s => s.id === targetStudentId);
      if (studentIndex !== -1) {
        const updatedStudents = [...students];
        const student = updatedStudents[studentIndex];
        
        student.skills = [
          ...(student.skills || []),
          {
            id: skillId,
            name: newSkill.name,
            level: newSkill.level,
            milestone: newSkill.milestone
          }
        ];
        
        setStudents(updatedStudents);
        setStudentSkills([...studentSkills, studentSkillData?.[0]]);
      }

      toast({
        title: "Skill added successfully",
        description: `${newSkill.name} has been added to the student's skill list`
      });
    } catch (err) {
      console.error('Error adding skill:', err);
      toast({
        title: "Error adding skill",
        description: "An error occurred while adding the skill",
        variant: "destructive"
      });
    }
  };

  const updateSkillLevel = async (studentId: string, skillId: string, newLevel: number) => {
    try {
      const { error } = await supabase
        .from('student_skills')
        .update({ 
          level: newLevel,
          updated_at: new Date().toISOString()
        })
        .match({ student_id: studentId, skill_id: skillId });

      if (error) throw error;

      // Update local state
      const updatedStudents = students.map(student => {
        if (student.id === studentId) {
          const updatedSkills = student.skills?.map(skill => {
            if (skill.id === skillId) {
              return {
                ...skill,
                level: newLevel,
                milestone: getMilestoneFromLevel(newLevel)
              };
            }
            return skill;
          });
          return { ...student, skills: updatedSkills };
        }
        return student;
      });

      setStudents(updatedStudents);

      toast({
        title: "Skill updated",
        description: "Skill level has been updated successfully"
      });
    } catch (err) {
      console.error('Error updating skill level:', err);
      toast({
        title: "Error updating skill",
        description: "Failed to update skill level",
        variant: "destructive"
      });
    }
  };
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-destructive space-y-2">
        <AlertCircle className="h-10 w-10" />
        <p>{error}</p>
      </div>
    );
  }

  // Check if we need to show empty state
  const isEmpty = skills.length === 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex flex-col md:flex-row gap-3 w-full">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search students..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          
          <Select 
            value={filterStatus} 
            onValueChange={(value) => setFilterStatus(value as 'all' | 'active' | 'inactive')}
          >
            <SelectTrigger className="w-full sm:w-40">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Filter students" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Students</SelectItem>
              <SelectItem value="active">Active Students</SelectItem>
              <SelectItem value="inactive">Inactive Students</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <Button 
          className="w-full sm:w-auto" 
          onClick={() => setIsAddSkillOpen(true)}
        >
          <Plus className="mr-2 h-4 w-4" />
          Add New Skill
        </Button>
      </div>
      
      {isEmpty ? (
        <Card className="p-8 text-center">
          <CardContent className="pt-4 flex flex-col items-center">
            <ListChecks className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No Skills Found</h3>
            <p className="text-muted-foreground mb-4">
              Get started by adding skills for your students to track progress
            </p>
            <Button onClick={() => setIsAddSkillOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add First Skill
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredStudents.map(student => (
            <StudentSkillCard 
              key={student.id} 
              student={student} 
              isSelected={selectedStudent === student.id}
              onSelect={() => setSelectedStudent(student.id === selectedStudent ? null : student.id)}
              onUpdateSkill={updateSkillLevel}
            />
          ))}
        </div>
      )}
      
      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-l-4 border-l-green-500">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="bg-green-100 text-green-700 p-3 rounded-full">
              <Award className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Total Skills</p>
              <p className="text-2xl font-bold">{skills.length}</p>
            </div>
          </CardContent>
        </Card>
        
        <Card className="border-l-4 border-l-blue-500">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="bg-blue-100 text-blue-700 p-3 rounded-full">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Students</p>
              <div className="flex items-baseline gap-2">
                <p className="text-2xl font-bold">{students.length}</p>
                <div className="flex gap-1 text-xs">
                  <Badge variant="outline" className="bg-green-50 text-green-700">
                    {students.filter(s => s.is_active).length} Active
                  </Badge>
                  <Badge variant="outline" className="bg-gray-50 text-gray-700">
                    {students.filter(s => !s.is_active).length} Inactive
                  </Badge>
                </div>
              </div>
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
              <p className="text-2xl font-bold">{studentSkills.length}</p>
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
