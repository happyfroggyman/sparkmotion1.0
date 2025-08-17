
import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Check, Star, Calendar, Download, Eye } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { saveAs } from 'file-saver';

interface Student {
  id: string;
  first_name: string;
  last_name: string;
}

interface Program {
  id: string;
  name: string;
  gym_id: string;
}

interface Skill {
  id: string;
  name: string;
  description: string | null;
  program_id: string;
  gym_id: string;
}

interface StudentSkill {
  id: string;
  student_id: string;
  skill_id: string;
  level: number;
  notes: string | null;
  updated_at: string;
  skill: Skill;
}

interface SkillWithProgress {
  id: string;
  name: string;
  description: string | null;
  status: 'not-started' | 'in-progress' | 'mastered';
  level: number;
  updated_at: string | null;
  notes: string | null;
}

interface SkillCategory {
  id: string;
  name: string;
  description: string;
  totalSkills: number;
  completedSkills: number;
  skills: SkillWithProgress[];
}

export function SkillProgress() {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [selectedProgramId, setSelectedProgramId] = useState<string>('');
  const [students, setStudents] = useState<Student[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [skillCategories, setSkillCategories] = useState<SkillCategory[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSkill, setSelectedSkill] = useState<SkillWithProgress | null>(null);
  const [skillDialogOpen, setSkillDialogOpen] = useState(false);

  // Fetch initial data
  useEffect(() => {
    const fetchInitialData = async () => {
      if (!profile?.gym_id || !user?.id) return;

      setLoading(true);
      setError(null);

      try {
        // Fetch students associated with the current parent (filter by parent_id)
        const { data: studentsData, error: studentsError } = await supabase
          .from('students')
          .select('id, first_name, last_name')
          .eq('gym_id', profile.gym_id)
          .eq('parent_id', user.id);

        if (studentsError) throw studentsError;

        // Fetch programs for the gym
        const { data: programsData, error: programsError } = await supabase
          .from('programs')
          .select('id, name, gym_id')
          .eq('gym_id', profile.gym_id);

        if (programsError) throw programsError;

        setStudents(studentsData || []);
        setPrograms(programsData || []);

        // Set default selections
        if (studentsData && studentsData.length > 0) {
          setSelectedStudentId(studentsData[0].id);
        }
        if (programsData && programsData.length > 0) {
          setSelectedProgramId(programsData[0].id);
        }
      } catch (err: any) {
        console.error('Error fetching initial data:', err);
        setError('Failed to load skill progress data');
      } finally {
        setLoading(false);
      }
    };

    fetchInitialData();
  }, [profile?.gym_id]);

  // Fetch skills when student or program changes
  useEffect(() => {
    const fetchSkills = async () => {
      if (!selectedStudentId || !selectedProgramId) {
        setSkillCategories([]);
        return;
      }

      try {
        // First, get all skills for the selected program
        const { data: programSkills, error: skillsError } = await supabase
          .from('skills')
          .select('id, name, description, gym_id')
          .eq('gym_id', profile?.gym_id);

        if (skillsError) throw skillsError;

        // Then get student progress for these skills
        const { data: studentSkillsData, error: studentSkillsError } = await supabase
          .from('skill_ratings')
          .select('id, skill_id, rating, updated_at')
          .eq('student_id', selectedStudentId);

        if (studentSkillsError) throw studentSkillsError;

        // Create a map of student skills for quick lookup
        const studentSkillsMap = new Map();
        studentSkillsData?.forEach(ss => {
          studentSkillsMap.set(ss.skill_id, ss);
        });

        // Transform skills data to include progress
        const skillsWithProgress: SkillWithProgress[] = (programSkills || []).map(skill => {
          const studentSkill = studentSkillsMap.get(skill.id);
          const rating = studentSkill?.rating || 0;
          
          // Convert rating to status (1-3 scale)
          let status: 'not-started' | 'in-progress' | 'mastered';
          if (rating === 0) {
            status = 'not-started';
          } else if (rating >= 3) {
            status = 'mastered';
          } else {
            status = 'in-progress';
          }

          return {
            id: skill.id,
            name: skill.name,
            description: skill.description,
            status,
            level: rating,
            updated_at: studentSkill?.updated_at || null,
            notes: studentSkill?.notes || null
          };
        });

        // Group skills by program
        const selectedProgram = programs.find(p => p.id === selectedProgramId);
        if (selectedProgram) {
          const totalSkills = skillsWithProgress.length;
          const completedSkills = skillsWithProgress.filter(s => s.status === 'mastered').length;

          const category: SkillCategory = {
            id: selectedProgram.id,
            name: selectedProgram.name,
            description: `Skills for ${selectedProgram.name} program`,
            totalSkills,
            completedSkills,
            skills: skillsWithProgress
          };

          setSkillCategories([category]);
        }
      } catch (err: any) {
        console.error('Error fetching skills:', err);
        setError('Failed to load skills data');
        setSkillCategories([]);
      }
    };

    fetchSkills();
  }, [selectedStudentId, selectedProgramId, programs, profile?.gym_id]);

  const handleExportReport = () => {
    if (!skillCategories.length) {
      toast({
        title: "No Data",
        description: "No skills data available to export",
        variant: "destructive"
      });
      return;
    }

    const selectedStudent = students.find(s => s.id === selectedStudentId);
    const selectedProgram = programs.find(p => p.id === selectedProgramId);
    
    const csvContent = [
      'Student,Program,Skill Name,Status,Last Updated,Notes',
      ...skillCategories.flatMap(category =>
        category.skills.map(skill => [
          `"${selectedStudent?.first_name} ${selectedStudent?.last_name}"`,
          `"${selectedProgram?.name}"`,
          `"${skill.name}"`,
          skill.status,
          skill.updated_at ? format(new Date(skill.updated_at), 'yyyy-MM-dd') : '',
          `"${skill.notes || ''}"`
        ].join(','))
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const fileName = `skill_progress_${selectedStudent?.first_name}_${selectedStudent?.last_name}_${new Date().toISOString().slice(0, 10)}.csv`;
    saveAs(blob, fileName);

    toast({
      title: "Export Successful",
      description: "Skill progress report has been downloaded",
    });
  };

  const totalSkills = skillCategories.reduce((sum, category) => sum + category.totalSkills, 0);
  const completedSkills = skillCategories.reduce((sum, category) => sum + category.completedSkills, 0);
  const progressPercentage = totalSkills > 0 ? Math.round((completedSkills / totalSkills) * 100) : 0;

  const selectedStudent = students.find(s => s.id === selectedStudentId);
  const selectedProgram = programs.find(p => p.id === selectedProgramId);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-center p-8">
          <p className="text-muted-foreground">Loading skill progress data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-center p-8">
          <p className="text-destructive">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-4 items-center justify-between">
        <h2 className="text-xl font-semibold">Skill Progress Tracker</h2>
        
        <div className="flex flex-wrap gap-3">
          <Select value={selectedStudentId} onValueChange={setSelectedStudentId}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select Student" />
            </SelectTrigger>
            <SelectContent>
              {students.map((student) => (
                <SelectItem key={student.id} value={student.id}>
                  {student.first_name} {student.last_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Select value={selectedProgramId} onValueChange={setSelectedProgramId}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select Program" />
            </SelectTrigger>
            <SelectContent>
              {programs.map((program) => (
                <SelectItem key={program.id} value={program.id}>
                  {program.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Button variant="outline" className="flex items-center gap-1" onClick={handleExportReport}>
            <Download className="h-4 w-4" />
            Export Report
          </Button>
        </div>
      </div>

      {!selectedStudentId || !selectedProgramId ? (
        <Card>
          <CardContent className="p-6">
            <p className="text-muted-foreground text-center">
              Please select a student and program to view skill progress.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle>
                    {selectedStudent?.first_name} {selectedStudent?.last_name}'s Progress
                  </CardTitle>
                  <CardDescription>
                    {selectedProgram?.name} Program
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

          {skillCategories.length === 0 ? (
            <Card>
              <CardContent className="p-6">
                <p className="text-muted-foreground text-center">
                  No skills found for this student and program combination.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-6 md:grid-cols-1">
              {skillCategories.map((category) => (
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
                        value={category.totalSkills > 0 ? (category.completedSkills / category.totalSkills) * 100 : 0} 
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
                              {skill.updated_at && (
                                <p className="text-xs text-muted-foreground">
                                  {format(new Date(skill.updated_at), 'MMM dd, yyyy')}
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
          )}
        </>
      )}
      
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
              
              {selectedSkill.description && (
                <div>
                  <p className="text-sm font-semibold mb-1">Description:</p>
                  <p className="text-sm text-muted-foreground">{selectedSkill.description}</p>
                </div>
              )}
              
              {selectedSkill.updated_at && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  <span>
                    {selectedSkill.status === 'mastered' 
                      ? 'Mastered on ' 
                      : 'Last updated on '
                    }
                    {format(new Date(selectedSkill.updated_at), 'MMMM dd, yyyy')}
                  </span>
                </div>
              )}
              
              {selectedSkill.notes && (
                <div className="p-3 bg-muted rounded-md">
                  <p className="text-sm font-semibold mb-1">Instructor Notes:</p>
                  <p className="text-sm">{selectedSkill.notes}</p>
                </div>
              )}
              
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
