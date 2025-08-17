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

  // Fetch skill progress for selected student
  const { data: skillCategories = [], isLoading: skillsLoading, error: skillsError } = useQuery({
    queryKey: ['parent-skill-progress', selectedStudentId, profile?.gym_id],
    queryFn: async () => {
      if (!selectedStudentId || !profile?.gym_id) return [];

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
          
          // Convert rating to status (3-star system: 1=Developing, 2=Proficient, 3=Advanced)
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

        // Create a single category with all skills
        const totalSkills = skillsWithProgress.length;
        const completedSkills = skillsWithProgress.filter(s => s.status === 'mastered').length;
        const selectedStudent = students.find(s => s.id === selectedStudentId);

        return skillsWithProgress.length > 0 ? [{
          id: 'all-skills',
          name: 'All Skills',
          description: `Skills progress for ${selectedStudent?.first_name || 'student'}`,
          totalSkills,
          completedSkills,
          skills: skillsWithProgress
        }] : [];

      } catch (error) {
        console.error('Error fetching skill progress:', error);
        throw error;
      }
    },
    enabled: !!selectedStudentId && !!profile?.gym_id
  });

  // Set default student selection when data loads
  useEffect(() => {
    if (students.length > 0 && !selectedStudentId) {
      setSelectedStudentId(students[0].id);
    }
  }, [students, selectedStudentId]);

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
    
    const csvContent = [
      'Student,Skill Name,Status,Rating Level,Last Updated,Notes',
      ...skillCategories.flatMap(category =>
        category.skills.map(skill => [
          `"${selectedStudent?.first_name} ${selectedStudent?.last_name}"`,
          `"${skill.name}"`,
          skill.status,
          skill.level.toString(),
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

  const isLoading = studentsLoading || skillsLoading;
  const error = studentsError || skillsError;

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
              <SelectValue placeholder="Select Child" />
            </SelectTrigger>
            <SelectContent>
              {students.map((student) => (
                <SelectItem key={student.id} value={student.id}>
                  {student.first_name} {student.last_name}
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

      {!selectedStudentId ? (
        <Card>
          <CardContent className="p-6">
            <p className="text-muted-foreground text-center">
              Please select a child to view skill progress.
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
                    Overall skill development progress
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
                  No skills found for this student. Skills will appear here once staff evaluates them.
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
                              <div className="flex items-center gap-2">
                                {skill.level > 0 && (
                                  <span className="text-xs text-muted-foreground">
                                    Level {skill.level}/3 - {
                                      skill.level === 1 ? 'Developing' : 
                                      skill.level === 2 ? 'Proficient' : 'Advanced'
                                    }
                                  </span>
                                )}
                                {skill.updated_at && (
                                  <span className="text-xs text-muted-foreground">
                                    • {format(new Date(skill.updated_at), 'MMM dd, yyyy')}
                                  </span>
                                )}
                              </div>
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
                    ? 'Advanced (Level 3)' 
                    : selectedSkill.status === 'in-progress' 
                      ? selectedSkill.level === 1 ? 'Developing (Level 1)' : 'Proficient (Level 2)'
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