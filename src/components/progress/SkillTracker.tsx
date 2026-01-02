import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle, 
  CardDescription,
  CardFooter
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { 
  Search, 
  Star, 
  ListFilter,
  Video,
  Image,
  Info,
  Award,
  Users,
  Target,
  Plus,
  Trash2
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export function SkillTracker() {
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);
  const [selectedSkillSet, setSelectedSkillSet] = useState('beginner');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [ratings, setRatings] = useState<{ [skillId: string]: number }>({});
  const [showAddSkillDialog, setShowAddSkillDialog] = useState(false);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedSkill, setSelectedSkill] = useState<any>(null);
  const [skillToDelete, setSkillToDelete] = useState<any>(null);
  const [skillFormData, setSkillFormData] = useState({ name: '', description: '', level: 'beginner' });
  const { toast } = useToast();
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const gymId = profile?.gym_id;

  // Fetch students for the gym
  const { data: students, isLoading: studentsLoading } = useQuery({
    queryKey: ['skill-students', gymId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('students')
        .select('*')
        .eq('gym_id', gymId)
        .order('last_name');
      
      if (error) throw error;
      return data;
    },
    enabled: !!gymId,
  });

  // Fetch skills for the selected level and gym
  const { data: skills, isLoading: skillsLoading, error: skillsError } = useQuery({
    queryKey: ['skills', selectedSkillSet, gymId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('skills')
        .select('*')
        .eq('level', selectedSkillSet)
        .eq('gym_id', gymId)
        .order('name');
      
      if (error) throw error;
      return data as any[];
    },
    enabled: !!selectedSkillSet && !!gymId,
  });

  // Fetch existing ratings for the selected student
  const { data: studentRatings, isLoading: ratingsLoading } = useQuery({
    queryKey: ['studentRatings', selectedStudent],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('skill_ratings')
        .select('skill_id, rating')
        .eq('student_id', selectedStudent || '');
      
      if (error) throw error;
      return data as any[];
    },
    enabled: !!selectedStudent,
  });

  // Save ratings mutation
  const saveRatingsMutation = useMutation({
    mutationFn: async () => {
      if (!selectedStudent) throw new Error('No student selected');
      
      const updates = Object.entries(ratings).map(([skillId, rating]) => ({
        student_id: selectedStudent,
        skill_id: skillId,
        rating,
      }));

      const { error } = await supabase
        .from('skill_ratings')
        .upsert(updates, { onConflict: 'student_id, skill_id' });
        
      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Skill evaluations saved successfully.',
      });
      queryClient.invalidateQueries({ queryKey: ['studentRatings', selectedStudent] });
    },
    onError: (error) => {
      console.error('Error saving ratings:', error);
      toast({
        title: 'Error',
        description: 'Failed to save evaluations. Please try again.',
        variant: 'destructive',
      });
    },
  });

  // Add skill mutation - accepts form data as parameter to avoid stale closure
  const addSkillMutation = useMutation({
    mutationFn: async (formData: { name: string; description: string; level: string }) => {
      if (!formData.name || !formData.level || !gymId) {
        throw new Error('Missing required fields');
      }
      
      const { error } = await supabase
        .from('skills')
        .insert({
          name: formData.name,
          description: formData.description || null,
          level: formData.level,
          gym_id: gymId,
          has_video: false,
          has_image: false
        });
      
      if (error) throw error;
      
      // Return the level so onSuccess can use it for cache invalidation
      return formData.level;
    },
    onSuccess: (savedLevel) => {
      toast({
        title: 'Success',
        description: 'Skill added to evaluation system.',
      });
      // Invalidate both the current view AND the level the skill was added to
      queryClient.invalidateQueries({ queryKey: ['skills', selectedSkillSet, gymId] });
      if (savedLevel !== selectedSkillSet) {
        queryClient.invalidateQueries({ queryKey: ['skills', savedLevel, gymId] });
      }
      setShowAddSkillDialog(false);
      setSkillFormData({ name: '', description: '', level: 'beginner' });
    },
    onError: (error) => {
      console.error('Error adding skill:', error);
      toast({
        title: 'Error',
        description: 'Failed to add skill. Please try again.',
        variant: 'destructive',
      });
    },
  });

  // Delete skill mutation
  const deleteSkillMutation = useMutation({
    mutationFn: async (skillId: string) => {
      const { error } = await supabase
        .from('skills')
        .delete()
        .eq('id', skillId)
        .eq('gym_id', gymId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Skill deleted successfully.',
      });
      queryClient.invalidateQueries({ queryKey: ['skills', selectedSkillSet, gymId] });
    },
    onError: (error) => {
      console.error('Error deleting skill:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete skill. Please try again.',
        variant: 'destructive',
      });
    },
  });

  // Skill sets
  const skillSets = [
    { id: 'beginner', name: 'Beginner Level' },
    { id: 'intermediate', name: 'Intermediate Level' },
    { id: 'advanced', name: 'Advanced Level' }
  ];

  // Update ratings when student ratings change
  useEffect(() => {
    if (studentRatings) {
      const ratingsMap = studentRatings.reduce((acc, r) => {
        acc[r.skill_id] = r.rating;
        return acc;
      }, {} as { [skillId: string]: number });
      setRatings(ratingsMap);
    } else {
      setRatings({});
    }
  }, [studentRatings]);

  const filteredStudents = students?.filter(student => 
    `${student.first_name} ${student.last_name}`.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  const handleRateSkill = (skillId: string, rating: number) => {
    setRatings(prev => ({ ...prev, [skillId]: rating }));
  };

  const handleAddSkill = () => {
    addSkillMutation.mutate(skillFormData);
  };

  const handleSkillInputChange = (field: string, value: string) => {
    setSkillFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleShowDetails = (skill: any) => {
    setSelectedSkill(skill);
    setShowDetailsDialog(true);
  };

  const handleDeleteSkill = (skill: any) => {
    setSkillToDelete(skill);
    setShowDeleteDialog(true);
  };

  const confirmDeleteSkill = () => {
    if (skillToDelete) {
      deleteSkillMutation.mutate(skillToDelete.id);
      setShowDeleteDialog(false);
      setSkillToDelete(null);
    }
  };
  
  if (studentsLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-full" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </div>
    );
  }
  
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle>Students</CardTitle>
            <CardDescription>Select a student to rate skills</CardDescription>
            <div className="mt-2">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search students..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[400px]">
              <div className="space-y-1">
                {filteredStudents && filteredStudents.length > 0 ? (
                  filteredStudents.map(student => (
                    <div
                      key={student.id}
                      className={`p-2 rounded-md cursor-pointer transition-colors ${
                        selectedStudent === student.id ? 'bg-primary text-primary-foreground' : 'hover:bg-accent'
                      }`}
                      onClick={() => setSelectedStudent(student.id)}
                    >
                      <div className="font-medium">{student.first_name} {student.last_name}</div>
                      {student.skill_level && (
                        <div className={`text-xs ${selectedStudent === student.id ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>
                          Level: {student.skill_level}
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="text-center py-4 text-muted-foreground">
                    No students found
                  </div>
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
        
        <Card className="md:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Skill Evaluation</CardTitle>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setShowAddSkillDialog(true)}
                  className="flex items-center gap-1"
                >
                  <Plus className="h-4 w-4" />
                  Add Skill
                </Button>
                
                <Select value={selectedSkillSet} onValueChange={setSelectedSkillSet}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Select skill level" />
                  </SelectTrigger>
                  <SelectContent>
                    {skillSets.map(set => (
                      <SelectItem key={set.id} value={set.id}>{set.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as 'list' | 'grid')}>
                  <TabsList className="h-9">
                    <TabsTrigger value="list" className="px-3">List</TabsTrigger>
                    <TabsTrigger value="grid" className="px-3">Grid</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
            </div>
            
            {selectedStudent ? (
              <CardDescription>
                Rating skills for {filteredStudents?.find(s => s.id === selectedStudent)?.first_name} {filteredStudents?.find(s => s.id === selectedStudent)?.last_name}
              </CardDescription>
            ) : (
              <CardDescription>
                Select a student to begin skill evaluation
              </CardDescription>
            )}
          </CardHeader>
          <CardContent>
            {!selectedStudent ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <ListFilter className="h-10 w-10 text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No Student Selected</h3>
                <p className="text-sm text-muted-foreground">
                  Please select a student from the list to begin skill evaluation
                </p>
              </div>
            ) : skillsLoading || ratingsLoading ? (
              <div className="text-center py-10">Loading skills...</div>
            ) : viewMode === 'list' ? (
              <ScrollArea className="h-[400px]">
                <div className="space-y-4">
                  {skills?.map(skill => (
                    <Card key={skill.id} className="overflow-hidden">
                      <div className="flex flex-col sm:flex-row">
                        <CardContent className="p-4 flex-1">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-medium">{skill.name}</h4>
                            <div className="flex gap-1">
                              {skill.has_video && (
                                <Badge variant="outline" className="bg-blue-50 text-blue-700">
                                  <Video className="h-3 w-3 mr-1" /> Video
                                </Badge>
                              )}
                              {skill.has_image && (
                                <Badge variant="outline" className="bg-purple-50 text-purple-700">
                                  <Image className="h-3 w-3 mr-1" /> Image
                                </Badge>
                              )}
                            </div>
                          </div>
                          <p className="text-sm text-muted-foreground mb-4">{skill.description}</p>
                            <div className="flex gap-1 mt-2">
                              {[1, 2, 3].map(rating => (
                              <Button
                                key={rating}
                                variant="outline"
                                size="sm"
                                className="h-8 w-8 p-0"
                                onClick={() => handleRateSkill(skill.id, rating)}
                              >
                                <Star className={`h-4 w-4 ${rating <= (ratings[skill.id] || 0) ? 'fill-primary text-primary' : ''}`} />
                              </Button>
                            ))}
                          </div>
                        </CardContent>
                        <div className="w-full sm:w-40 bg-accent flex items-center justify-center p-4 gap-2">
                          <Button variant="outline" size="sm" onClick={() => handleShowDetails(skill)}>
                            <Info className="h-4 w-4 mr-1" /> Details
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => handleDeleteSkill(skill)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </ScrollArea>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {skills?.map(skill => (
                  <Card key={skill.id} className="overflow-hidden">
                    <CardHeader className="p-3">
                      <CardTitle className="text-base">{skill.name}</CardTitle>
                    </CardHeader>
                    <CardContent className="p-3 pt-0">
                        <div className="flex gap-1 mb-2">
                          {[1, 2, 3].map(rating => (
                          <Button
                            key={rating}
                            variant="outline"
                            size="sm"
                            className="h-6 w-6 p-0"
                            onClick={() => handleRateSkill(skill.id, rating)}
                          >
                            <Star className={`h-3 w-3 ${rating <= (ratings[skill.id] || 0) ? 'fill-primary text-primary' : ''}`} />
                          </Button>
                        ))}
                      </div>
                      <div className="flex gap-1 mt-1 mb-2">
                        {skill.has_video && (
                          <Badge variant="outline" className="text-xs px-1 py-0">
                            <Video className="h-2 w-2 mr-1" /> Video
                          </Badge>
                        )}
                        {skill.has_image && (
                          <Badge variant="outline" className="text-xs px-1 py-0">
                            <Image className="h-2 w-2 mr-1" /> Image
                          </Badge>
                        )}
                      </div>
                      <div className="flex gap-1 mt-2">
                        <Button variant="outline" size="sm" onClick={() => handleShowDetails(skill)} className="flex-1">
                          <Info className="h-3 w-3" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => handleDeleteSkill(skill)}>
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
          <CardFooter className="flex justify-between border-t pt-4">
            <p className="text-sm text-muted-foreground">
              {skills?.length || 0} skills available in {skillSets.find(s => s.id === selectedSkillSet)?.name}
            </p>
            
            <Button 
              disabled={!selectedStudent || saveRatingsMutation.isPending} 
              onClick={() => saveRatingsMutation.mutate()}
            >
              {saveRatingsMutation.isPending ? 'Saving...' : 'Save Evaluations'}
            </Button>
          </CardFooter>
        </Card>
      </div>

      {/* Add Skill Dialog */}
      <Dialog open={showAddSkillDialog} onOpenChange={setShowAddSkillDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Add New Skill</DialogTitle>
            <DialogDescription>
              Create a new skill for the evaluation system.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="skill-name">Skill Name</Label>
              <Input 
                id="skill-name" 
                placeholder="Enter skill name" 
                value={skillFormData.name}
                onChange={(e) => handleSkillInputChange('name', e.target.value)}
                required
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="skill-description">Description (Optional)</Label>
              <Textarea
                id="skill-description"
                placeholder="Brief description of this skill"
                value={skillFormData.description}
                onChange={(e) => handleSkillInputChange('description', e.target.value)}
                className="resize-none"
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="skill-level">Category</Label>
              <Select 
                value={skillFormData.level} 
                onValueChange={(value) => handleSkillInputChange('level', value)}
              >
                <SelectTrigger id="skill-level">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="beginner">Beginner Level</SelectItem>
                  <SelectItem value="intermediate">Intermediate Level</SelectItem>
                  <SelectItem value="advanced">Advanced Level</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <DialogFooter>
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => setShowAddSkillDialog(false)}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleAddSkill}
              disabled={!skillFormData.name || addSkillMutation.isPending}
            >
              {addSkillMutation.isPending ? 'Adding...' : 'Add Skill'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Skill Details Dialog */}
      <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Skill Details</DialogTitle>
            <DialogDescription>
              View detailed information about this skill.
            </DialogDescription>
          </DialogHeader>
          
          {selectedSkill && (
            <div className="space-y-4 py-4">
              <div className="grid gap-2">
                <Label className="text-sm font-medium">Name</Label>
                <p className="text-sm text-muted-foreground">{selectedSkill.name}</p>
              </div>
              
              <div className="grid gap-2">
                <Label className="text-sm font-medium">Category</Label>
                <p className="text-sm text-muted-foreground">{selectedSkill.level === 'beginner' ? 'Beginner Level' : selectedSkill.level === 'intermediate' ? 'Intermediate Level' : 'Advanced Level'}</p>
              </div>
              
              {selectedSkill.description && (
                <div className="grid gap-2">
                  <Label className="text-sm font-medium">Description</Label>
                  <p className="text-sm text-muted-foreground">{selectedSkill.description}</p>
                </div>
              )}
            </div>
          )}
          
          <DialogFooter>
            <Button onClick={() => setShowDetailsDialog(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-l-4 border-l-green-500">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="bg-green-100 text-green-700 p-3 rounded-full">
              <Award className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Total Skills</p>
              <p className="text-2xl font-bold">{skills?.length || 0}</p>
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
              <p className="text-2xl font-bold">{students?.length || 0}</p>
            </div>
          </CardContent>
        </Card>
        
        <Card className="border-l-4 border-l-purple-500">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="bg-purple-100 text-purple-700 p-3 rounded-full">
              <Target className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Evaluations Completed</p>
              <p className="text-2xl font-bold">{studentRatings?.length || 0}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Skill</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete the skill "{skillToDelete?.name}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowDeleteDialog(false);
                setSkillToDelete(null);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDeleteSkill}
              disabled={deleteSkillMutation.isPending}
            >
              {deleteSkillMutation.isPending ? 'Deleting...' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}