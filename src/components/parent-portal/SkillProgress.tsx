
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
import { useQuery, useQueryClient } from '@tanstack/react-query';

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
  const queryClient = useQueryClient();
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [selectedProgramId, setSelectedProgramId] = useState<string>('');
  const [selectedSkill, setSelectedSkill] = useState<SkillWithProgress | null>(null);
  const [skillDialogOpen, setSkillDialogOpen] = useState(false);

  // Fetch students for this parent
  const { data: students = [], isLoading: studentsLoading, error: studentsError } = useQuery({
    queryKey: ['parent-students', user?.id, profile?.gym_id],
    queryFn: async () => {
      if (!profile?.gym_id || !user?.id) return [];
      
      const { data, error } = await supabase
        .from('students')
        .select('id, first_name, last_name')
        .eq('gym_id', profile.gym_id)
        .eq('parent_id', user.id);

      if (error) throw error;
      return data || [];
    },
    enabled: !!profile?.gym_id && !!user?.id
  });

  // Fetch programs for the selected student based on their enrollments
  const { data: programs = [], isLoading: programsLoading, error: programsError } = useQuery({
    queryKey: ['parent-student-programs', selectedStudentId, profile?.gym_id],
    queryFn: async () => {
      if (!selectedStudentId || !profile?.gym_id) return [];
      
      // Get programs for classes the student is enrolled in
      const { data, error } = await supabase
        .from('enrollments')
        .select(`
          classes:classes!inner(
            program_id,
            programs:programs!inner(
              id,
              name,
              gym_id
            )
          )
        `)
        .eq('student_id', selectedStudentId)
        .eq('active', true);

      if (error) {
        console.error('Error fetching student programs:', error);
        throw error;
      }

      // Extract unique programs from the nested data
      const uniquePrograms = new Map();
      data?.forEach(enrollment => {
        if (enrollment.classes?.programs) {
          const program = enrollment.classes.programs;
          if (program.gym_id === profile.gym_id) {
            uniquePrograms.set(program.id, program);
          }
        }
      });

      return Array.from(uniquePrograms.values());
    },
    enabled: !!selectedStudentId && !!profile?.gym_id
  });

  // Fetch skill progress for selected student and program
  const { data: skillCategories = [], isLoading: skillsLoading, error: skillsError } = useQuery({
    queryKey: ['parent-skill-progress', selectedStudentId, selectedProgramId, profile?.gym_id],
    queryFn: async () => {
      if (!selectedStudentId || !selectedProgramId || !profile?.gym_id) return [];

      try {
        // Get all skills for the gym
        const { data: skills, error: skillsError } = await supabase
          .from('skills')
          .select('id, name, description, gym_id')
          .eq('gym_id', profile.gym_id);

        if (skillsError) throw skillsError;

        // Get skill ratings for this student
        const { data: skillRatings, error: ratingsError } = await supabase
          .from('skill_ratings')
          .select('id, skill_id, rating, updated_at, notes')
          .eq('student_id', selectedStudentId)
          .eq('gym_id', profile.gym_id);

        if (ratingsError) throw ratingsError;

        // Create a map for quick lookup
        const ratingsMap = new Map();
        skillRatings?.forEach(rating => {
          ratingsMap.set(rating.skill_id, rating);
        });

        // Transform skills with progress
        const skillsWithProgress: SkillWithProgress[] = (skills || []).map(skill => {
          const rating = ratingsMap.get(skill.id);
          const ratingValue = rating?.rating || 0;
          
          // Convert rating to status (3-star system)
          let status: 'not-started' | 'in-progress' | 'mastered';
          if (ratingValue === 0) {
            status = 'not-started';
          } else if (ratingValue >= 3) {
            status = 'mastered';
          } else {
            status = 'in-progress';
          }

          return {
            id: skill.id,
            name: skill.name,
            description: skill.description,
            status,
            level: ratingValue,
            updated_at: rating?.updated_at || null,
            notes: rating?.notes || null
          };
        });

        // Group by selected program
        const selectedProgram = programs.find(p => p.id === selectedProgramId);
        if (selectedProgram) {
          const totalSkills = skillsWithProgress.length;
          const completedSkills = skillsWithProgress.filter(s => s.status === 'mastered').length;

          return [{
            id: selectedProgram.id,
            name: selectedProgram.name,
            description: `Skills for ${selectedProgram.name} program`,
            totalSkills,
            completedSkills,
            skills: skillsWithProgress
          }];
        }

        return [];
      } catch (error) {
        console.error('Error fetching skill progress:', error);
        throw error;
      }
    },
    enabled: !!selectedStudentId && !!selectedProgramId && !!profile?.gym_id && programs.length > 0
  });

  // Set default selections when data loads
  useEffect(() => {
    if (students.length > 0 && !selectedStudentId) {
      setSelectedStudentId(students[0].id);
    }
  }, [students, selectedStudentId]);

  // Reset program selection when student changes
  useEffect(() => {
    if (selectedStudentId) {
      setSelectedProgramId('');
    }
  }, [selectedStudentId]);

  useEffect(() => {
    if (programs.length > 0 && !selectedProgramId) {
      setSelectedProgramId(programs[0].id);
    }
  }, [programs, selectedProgramId]);

  // Setup real-time subscription for skill ratings updates
  useEffect(() => {
    if (!profile?.gym_id) return;

    const channel = supabase
      .channel('skill-ratings-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'skill_ratings',
          filter: `gym_id=eq.${profile.gym_id}`
        },
        () => {
          // Invalidate queries when skill ratings change
          queryClient.invalidateQueries({ queryKey: ['parent-skill-progress'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile?.gym_id, queryClient]);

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

  const isLoading = studentsLoading || programsLoading || skillsLoading;
  const error = studentsError || programsError || skillsError;

  if (isLoading) {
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
          <p className="text-destructive">
            Failed to load skill progress data. Please try again.
          </p>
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
