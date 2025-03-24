
import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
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
import { 
  Search, 
  Star, 
  ListFilter,
  Video,
  Image,
  Info
} from 'lucide-react';

export function StaffSkillTracking() {
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);
  const [selectedSkillSet, setSelectedSkillSet] = useState('beginner');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const { toast } = useToast();
  
  // Fetch students
  const { data: students, isLoading: studentsLoading } = useQuery({
    queryKey: ['skill-students'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('students')
        .select('*')
        .order('last_name');
        
      if (error) throw error;
      return data;
    }
  });
  
  // Mock skill sets
  const skillSets = [
    { id: 'beginner', name: 'Beginner Level' },
    { id: 'intermediate', name: 'Intermediate Level' },
    { id: 'advanced', name: 'Advanced Level' }
  ];
  
  // Mock skills
  const skills = [
    { id: 1, name: 'Forward Roll', level: 'beginner', description: 'Basic forward roll from standing position to standing position', hasVideo: true, hasImage: true },
    { id: 2, name: 'Backward Roll', level: 'beginner', description: 'Basic backward roll from sitting position to standing position', hasVideo: true, hasImage: true },
    { id: 3, name: 'Cartwheel', level: 'beginner', description: 'Sideways handstand with quarter turns in and out', hasVideo: true, hasImage: false },
    { id: 4, name: 'Handstand', level: 'intermediate', description: 'Vertical balance on hands with straight body alignment', hasVideo: true, hasImage: true },
    { id: 5, name: 'Round-off', level: 'intermediate', description: 'Cartwheel with quarter turn landing on two feet', hasVideo: false, hasImage: true },
    { id: 6, name: 'Back Walkover', level: 'intermediate', description: 'Backward movement from stand through bridge to stand', hasVideo: true, hasImage: false },
    { id: 7, name: 'Back Handspring', level: 'advanced', description: 'Explosive backward movement through handstand phase', hasVideo: true, hasImage: true },
    { id: 8, name: 'Front Tuck', level: 'advanced', description: 'Forward salto in tucked position', hasVideo: true, hasImage: true },
    { id: 9, name: 'Back Tuck', level: 'advanced', description: 'Backward salto in tucked position', hasVideo: true, hasImage: false },
  ].filter(skill => skill.level === selectedSkillSet);
  
  const filteredStudents = students?.filter(student => 
    `${student.first_name} ${student.last_name}`.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  // UI helpers
  const handleRateSkill = (skillId: number, rating: number) => {
    // In a real app, we would save this to the database
    toast({
      title: "Skill rated",
      description: `Skill has been rated ${rating}/5`,
    });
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
              <Input
                placeholder="Search students..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full"
                startIcon={<Search className="h-4 w-4" />}
              />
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
            ) : viewMode === 'list' ? (
              <ScrollArea className="h-[400px]">
                <div className="space-y-4">
                  {skills.map(skill => (
                    <Card key={skill.id} className="overflow-hidden">
                      <div className="flex flex-col sm:flex-row">
                        <CardContent className="p-4 flex-1">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-medium">{skill.name}</h4>
                            <div className="flex gap-1">
                              {skill.hasVideo && (
                                <Badge variant="outline" className="bg-blue-50 text-blue-700">
                                  <Video className="h-3 w-3 mr-1" /> Video
                                </Badge>
                              )}
                              {skill.hasImage && (
                                <Badge variant="outline" className="bg-purple-50 text-purple-700">
                                  <Image className="h-3 w-3 mr-1" /> Image
                                </Badge>
                              )}
                            </div>
                          </div>
                          <p className="text-sm text-muted-foreground mb-4">{skill.description}</p>
                          <div className="flex gap-1 mt-2">
                            {[1, 2, 3, 4, 5].map(rating => (
                              <Button
                                key={rating}
                                variant="outline"
                                size="sm"
                                className="h-8 w-8 p-0"
                                onClick={() => handleRateSkill(skill.id, rating)}
                              >
                                <Star className={`h-4 w-4 ${rating <= 3 ? 'fill-primary text-primary' : ''}`} />
                              </Button>
                            ))}
                          </div>
                        </CardContent>
                        <div className="w-full sm:w-32 bg-accent flex items-center justify-center p-4">
                          <Button variant="outline" size="sm">
                            <Info className="h-4 w-4 mr-1" /> Details
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </ScrollArea>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {skills.map(skill => (
                  <Card key={skill.id} className="overflow-hidden">
                    <CardHeader className="p-3">
                      <CardTitle className="text-base">{skill.name}</CardTitle>
                    </CardHeader>
                    <CardContent className="p-3 pt-0">
                      <div className="flex gap-1 mb-2">
                        {[1, 2, 3, 4, 5].map(rating => (
                          <Button
                            key={rating}
                            variant="outline"
                            size="sm"
                            className="h-6 w-6 p-0"
                            onClick={() => handleRateSkill(skill.id, rating)}
                          >
                            <Star className={`h-3 w-3 ${rating <= 2 ? 'fill-primary text-primary' : ''}`} />
                          </Button>
                        ))}
                      </div>
                      <div className="flex gap-1 mt-1">
                        {skill.hasVideo && (
                          <Badge variant="outline" className="text-xs px-1 py-0">
                            <Video className="h-2 w-2 mr-1" /> Video
                          </Badge>
                        )}
                        {skill.hasImage && (
                          <Badge variant="outline" className="text-xs px-1 py-0">
                            <Image className="h-2 w-2 mr-1" /> Image
                          </Badge>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
          <CardFooter className="flex justify-between border-t pt-4">
            <p className="text-sm text-muted-foreground">
              {skills.length} skills available in {skillSets.find(s => s.id === selectedSkillSet)?.name}
            </p>
            
            <Button disabled={!selectedStudent}>
              Save Evaluations
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
