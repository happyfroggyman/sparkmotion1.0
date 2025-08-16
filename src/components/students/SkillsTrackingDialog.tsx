import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription 
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Star, Video, Image as ImageIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

interface Skill {
  id: string;
  name: string;
  level: string; // 'beginner', 'intermediate', 'advanced'
  description?: string;
  has_video?: boolean;
  has_image?: boolean;
}

interface StudentSkill {
  id: string;
  skill_id: string;
  level: number; // 1-3 rating
  notes?: string;
}

interface SkillsTrackingDialogProps {
  studentId: string;
  studentName: string;
  isOpen: boolean;
  onClose: () => void;
}

export function SkillsTrackingDialog({ 
  studentId, 
  studentName, 
  isOpen, 
  onClose 
}: SkillsTrackingDialogProps) {
  const [selectedLevel, setSelectedLevel] = useState('beginner');
  const [ratings, setRatings] = useState<{ [skillId: string]: number }>({});
  const { toast } = useToast();
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const gymId = profile?.gym_id;

  // Fetch skills for the gym
  const { data: skills, isLoading: skillsLoading } = useQuery({
    queryKey: ['skills', selectedLevel, gymId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('skills')
        .select('*')
        .eq('level', selectedLevel)
        .eq('gym_id', gymId)
        .order('name');
      
      if (error) throw error;
      return data as Skill[];
    },
    enabled: !!selectedLevel && !!gymId,
  });

  // Fetch existing student skill ratings
  const { data: studentSkills, isLoading: studentSkillsLoading } = useQuery({
    queryKey: ['student-skills', studentId, gymId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('student_skills')
        .select('*')
        .eq('student_id', studentId)
        .eq('gym_id', gymId);
      
      if (error) throw error;
      return data as StudentSkill[];
    },
    enabled: !!studentId && !!gymId,
  });

  // Update local ratings when student skills data changes
  useEffect(() => {
    if (studentSkills) {
      const ratingsMap: { [skillId: string]: number } = {};
      studentSkills.forEach(ss => {
        ratingsMap[ss.skill_id] = ss.level;
      });
      setRatings(ratingsMap);
    }
  }, [studentSkills]);

  // Mutation to save skill ratings
  const saveRatingsMutation = useMutation({
    mutationFn: async (ratingsToSave: { [skillId: string]: number }) => {
      const promises = Object.entries(ratingsToSave).map(async ([skillId, rating]) => {
        // Check if student skill record exists
        const existingSkill = studentSkills?.find(ss => ss.skill_id === skillId);
        
        if (existingSkill) {
          // Update existing record
          const { error } = await supabase
            .from('student_skills')
            .update({ 
              level: rating,
              updated_at: new Date().toISOString()
            })
            .eq('id', existingSkill.id);
          
          if (error) throw error;
        } else {
          // Create new record
          const { error } = await supabase
            .from('student_skills')
            .insert({
              student_id: studentId,
              skill_id: skillId,
              level: rating,
              gym_id: gymId,
            });
          
          if (error) throw error;
        }
      });
      
      await Promise.all(promises);
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Skill ratings saved successfully.',
      });
      queryClient.invalidateQueries({ queryKey: ['student-skills', studentId, gymId] });
    },
    onError: (error) => {
      console.error('Error saving skill ratings:', error);
      toast({
        title: 'Error',
        description: 'Failed to save skill ratings. Please try again.',
        variant: 'destructive',
      });
    },
  });

  // Handle skill rating change
  const handleRateSkill = (skillId: string, rating: number) => {
    setRatings(prev => ({
      ...prev,
      [skillId]: rating
    }));
  };

  // Handle save evaluations
  const handleSaveEvaluations = () => {
    const ratingsToSave = Object.fromEntries(
      Object.entries(ratings).filter(([_, rating]) => rating > 0)
    );
    
    if (Object.keys(ratingsToSave).length === 0) {
      toast({
        title: 'No ratings to save',
        description: 'Please rate at least one skill before saving.',
        variant: 'destructive',
      });
      return;
    }
    
    saveRatingsMutation.mutate(ratingsToSave);
  };

  // Render star rating component
  const renderStarRating = (skillId: string, currentRating: number) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3].map((star) => (
          <button
            key={star}
            onClick={() => handleRateSkill(skillId, star)}
            className="p-1 rounded hover:bg-muted transition-colors"
          >
            <Star
              className={`h-5 w-5 transition-colors ${
                star <= currentRating
                  ? 'fill-yellow-400 text-yellow-400'
                  : 'text-muted-foreground hover:text-yellow-400'
              }`}
            />
          </button>
        ))}
      </div>
    );
  };

  const skillLevels = [
    { value: 'beginner', label: 'Beginner' },
    { value: 'intermediate', label: 'Intermediate' },
    { value: 'advanced', label: 'Advanced' },
  ];

  if (!isOpen) {
    console.log('SkillsTrackingDialog: isOpen is false, returning null');
    return null;
  }
  
  console.log('SkillsTrackingDialog: Rendering dialog, props:', { studentId, studentName, isOpen });

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>Skills Tracking - {studentName}</DialogTitle>
          <DialogDescription>
            Rate {studentName}'s skills using the 3-star system (1 = Developing, 2 = Proficient, 3 = Advanced)
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Skill Level Tabs */}
          <Tabs value={selectedLevel} onValueChange={setSelectedLevel}>
            <TabsList className="grid w-full grid-cols-3">
              {skillLevels.map(level => (
                <TabsTrigger key={level.value} value={level.value}>
                  {level.label}
                </TabsTrigger>
              ))}
            </TabsList>

            {skillLevels.map(level => (
              <TabsContent key={level.value} value={level.value}>
                <ScrollArea className="h-[50vh] pr-4">
                  {skillsLoading ? (
                    <div className="space-y-4">
                      {[...Array(3)].map((_, i) => (
                        <Card key={i}>
                          <CardHeader>
                            <Skeleton className="h-5 w-3/4" />
                          </CardHeader>
                          <CardContent>
                            <Skeleton className="h-4 w-full mb-2" />
                            <Skeleton className="h-8 w-32" />
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : skills && skills.length > 0 ? (
                    <div className="space-y-4">
                      {skills.map((skill) => (
                        <Card key={skill.id}>
                          <CardHeader>
                            <div className="flex items-center justify-between">
                              <CardTitle className="text-lg">{skill.name}</CardTitle>
                              <div className="flex items-center gap-2">
                                {skill.has_video && (
                                  <Badge variant="secondary" className="flex items-center gap-1">
                                    <Video className="h-3 w-3" />
                                    Video
                                  </Badge>
                                )}
                                {skill.has_image && (
                                  <Badge variant="secondary" className="flex items-center gap-1">
                                    <ImageIcon className="h-3 w-3" />
                                    Image
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </CardHeader>
                          <CardContent>
                            {skill.description && (
                              <p className="text-sm text-muted-foreground mb-4">
                                {skill.description}
                              </p>
                            )}
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-medium">Rating:</span>
                              {renderStarRating(skill.id, ratings[skill.id] || 0)}
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      No {level.label.toLowerCase()} skills found for this gym.
                    </div>
                  )}
                </ScrollArea>
              </TabsContent>
            ))}
          </Tabs>

          {/* Action Buttons */}
          <div className="flex justify-between pt-4 border-t">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button 
              onClick={handleSaveEvaluations}
              disabled={saveRatingsMutation.isPending}
            >
              {saveRatingsMutation.isPending ? 'Saving...' : 'Save Evaluations'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}