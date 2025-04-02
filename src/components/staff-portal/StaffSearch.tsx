import { useState } from 'react';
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
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Search, 
  User, 
  Calendar, 
  Phone, 
  Mail, 
  AlertTriangle, 
  Dumbbell, 
  Clock,
  FileText,
  Edit
} from 'lucide-react';
import { Class } from '@/types/Class';

export function StaffSearch() {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchType, setSearchType] = useState<'students' | 'classes'>('students');
  const [selectedStudent, setSelectedStudent] = useState<any | null>(null);
  const [selectedClass, setSelectedClass] = useState<any | null>(null);
  
  // Fetch students
  const { data: students, isLoading: studentsLoading } = useQuery({
    queryKey: ['search-students'],
    queryFn: async () => {
      if (!searchQuery.trim() && searchType === 'students') return [];
      
      const { data, error } = await supabase
        .from('students')
        .select('*')
        .order('last_name');
        
      if (error) throw error;
      return data;
    },
    enabled: searchType === 'students'
  });
  
  // Fetch classes
  const { data: classes, isLoading: classesLoading } = useQuery({
    queryKey: ['search-classes'],
    queryFn: async () => {
      if (!searchQuery.trim() && searchType === 'classes') return [];
      
      const { data, error } = await supabase
        .from('classes')
        .select('*')
        .order('title');
        
      if (error) throw error;
      return data;
    },
    enabled: searchType === 'classes'
  });
  
  // Filter students based on search query
  const filteredStudents = students?.filter(student => {
    if (!searchQuery.trim()) return true;
    
    const fullName = `${student.first_name} ${student.last_name}`.toLowerCase();
    return fullName.includes(searchQuery.toLowerCase());
  });
  
  // Filter classes based on search query
  const filteredClasses = classes?.filter(cls => {
    if (!searchQuery.trim()) return true;
    
    return (cls as any).title || cls.name.toLowerCase().includes(searchQuery.toLowerCase());
  });
  
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Search</CardTitle>
          <CardDescription>
            Search for students, classes, or camps
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <Input
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full"
                  startIcon={<Search className="h-4 w-4" />}
                />
              </div>
              
              <Tabs value={searchType} onValueChange={(v) => setSearchType(v as 'students' | 'classes')}>
                <TabsList>
                  <TabsTrigger value="students">Students</TabsTrigger>
                  <TabsTrigger value="classes">Classes</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
            
            <ScrollArea className="h-[400px]">
              {searchType === 'students' && (
                <div className="space-y-2">
                  {filteredStudents && filteredStudents.length > 0 ? (
                    filteredStudents.map(student => (
                      <SearchStudentCard 
                        key={student.id} 
                        student={student} 
                        onClick={() => setSelectedStudent(student)} 
                      />
                    ))
                  ) : (
                    <div className="flex flex-col items-center justify-center py-10 text-center">
                      <User className="h-10 w-10 text-muted-foreground mb-4" />
                      <h3 className="text-lg font-medium mb-2">No Students Found</h3>
                      <p className="text-sm text-muted-foreground">
                        {searchQuery ? "Try adjusting your search term" : "Enter a search term to find students"}
                      </p>
                    </div>
                  )}
                </div>
              )}
              
              {searchType === 'classes' && (
                <div className="space-y-2">
                  {filteredClasses && filteredClasses.length > 0 ? (
                    filteredClasses.map(cls => (
                      <SearchClassCard 
                        key={cls.id} 
                        classData={cls} 
                        onClick={() => setSelectedClass(cls)} 
                      />
                    ))
                  ) : (
                    <div className="flex flex-col items-center justify-center py-10 text-center">
                      <Calendar className="h-10 w-10 text-muted-foreground mb-4" />
                      <h3 className="text-lg font-medium mb-2">No Classes Found</h3>
                      <p className="text-sm text-muted-foreground">
                        {searchQuery ? "Try adjusting your search term" : "Enter a search term to find classes"}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </ScrollArea>
          </div>
        </CardContent>
      </Card>
      
      {/* Student Details Dialog */}
      <Dialog open={!!selectedStudent} onOpenChange={(open) => !open && setSelectedStudent(null)}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Student Details</DialogTitle>
            <DialogDescription>
              View and manage student information
            </DialogDescription>
          </DialogHeader>
          
          {selectedStudent && (
            <div className="space-y-4">
              <div className="flex items-start gap-4">
                <Avatar className="h-16 w-16">
                  <AvatarFallback>
                    {selectedStudent.first_name[0]}{selectedStudent.last_name[0]}
                  </AvatarFallback>
                </Avatar>
                
                <div className="flex-1">
                  <h3 className="text-lg font-medium">
                    {selectedStudent.first_name} {selectedStudent.last_name}
                  </h3>
                  
                  <div className="flex flex-wrap gap-2 mt-2">
                    {selectedStudent.skill_level && (
                      <Badge variant="outline" className="bg-blue-50 text-blue-700">
                        <Dumbbell className="h-3 w-3 mr-1" /> {selectedStudent.skill_level}
                      </Badge>
                    )}
                    
                    <Badge variant="outline" className="bg-green-50 text-green-700">
                      <Clock className="h-3 w-3 mr-1" /> Active
                    </Badge>
                    
                    {selectedStudent.medical_info && (
                      <Badge variant="outline" className="bg-red-50 text-red-700">
                        <AlertTriangle className="h-3 w-3 mr-1" /> Medical Info
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-1 gap-4 border rounded-md p-4">
                <div className="space-y-1">
                  <p className="text-sm font-medium">Contact Information</p>
                  
                  {selectedStudent.phone && (
                    <div className="flex items-center text-sm">
                      <Phone className="h-3 w-3 mr-2 text-muted-foreground" />
                      <span>{selectedStudent.phone}</span>
                    </div>
                  )}
                  
                  {selectedStudent.email && (
                    <div className="flex items-center text-sm">
                      <Mail className="h-3 w-3 mr-2 text-muted-foreground" />
                      <span>{selectedStudent.email}</span>
                    </div>
                  )}
                  
                  {selectedStudent.parent_name && (
                    <div className="flex items-center text-sm">
                      <User className="h-3 w-3 mr-2 text-muted-foreground" />
                      <span>Parent: {selectedStudent.parent_name}</span>
                      {selectedStudent.relationship && <span> ({selectedStudent.relationship})</span>}
                    </div>
                  )}
                </div>
                
                {selectedStudent.medical_info && (
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Medical Information</p>
                    <p className="text-sm p-2 bg-red-50 text-red-700 rounded">
                      {selectedStudent.medical_info}
                    </p>
                  </div>
                )}
                
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium">Notes</p>
                    <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                      <Edit className="h-3 w-3" />
                    </Button>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    No notes available for this student.
                  </p>
                </div>
              </div>
              
              <div className="flex justify-between">
                <Button variant="outline" className="gap-2">
                  <FileText className="h-4 w-4" />
                  View Full Profile
                </Button>
                
                <div className="flex gap-2">
                  <Button variant="outline" className="gap-2">
                    <Calendar className="h-4 w-4" />
                    Attendance
                  </Button>
                  
                  <Button className="gap-2">
                    <Dumbbell className="h-4 w-4" />
                    Skills
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      
      {/* Class Details Dialog */}
      <Dialog open={!!selectedClass} onOpenChange={(open) => !open && setSelectedClass(null)}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Class Details</DialogTitle>
            <DialogDescription>
              View class information and schedule
            </DialogDescription>
          </DialogHeader>
          
          {selectedClass && (
            <div className="space-y-4">
              <div className={`p-4 rounded-md ${selectedClass.color || 'bg-primary/10'}`}>
                <h3 className="text-lg font-medium">
                  {selectedClass.title}
                </h3>
                <p className="text-sm">{selectedClass.level} | {selectedClass.room}</p>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-sm font-medium">Schedule</p>
                  <p className="text-sm">Day: {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][selectedClass.day_of_week]}</p>
                  <p className="text-sm">
                    Time: {selectedClass.start_time?.substring(0, 5)} - {selectedClass.end_time?.substring(0, 5)}
                  </p>
                </div>
                
                <div className="space-y-1">
                  <p className="text-sm font-medium">Capacity</p>
                  <p className="text-sm">{selectedClass.capacity} students</p>
                </div>
              </div>
              
              <div className="flex justify-end">
                <Button className="gap-2">
                  <Calendar className="h-4 w-4" />
                  Take Attendance
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SearchStudentCard({ student, onClick }: { student: any; onClick: () => void }) {
  return (
    <Card className="hover:bg-accent transition-colors cursor-pointer" onClick={onClick}>
      <CardContent className="p-4 flex items-center gap-4">
        <Avatar className="h-10 w-10">
          <AvatarFallback>{student.first_name[0]}{student.last_name[0]}</AvatarFallback>
        </Avatar>
        
        <div className="flex-1">
          <h4 className="font-medium">{student.first_name} {student.last_name}</h4>
          {student.skill_level && (
            <p className="text-xs text-muted-foreground">
              Level: {student.skill_level}
            </p>
          )}
        </div>
        
        <div className="flex gap-2">
          {student.medical_info && (
            <Badge variant="outline" className="bg-red-50 text-red-700">
              <AlertTriangle className="h-3 w-3 mr-1" /> Medical
            </Badge>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function SearchClassCard({ classData, onClick }: { classData: any; onClick: () => void }) {
  return (
    <Card 
      className={`hover:bg-accent transition-colors cursor-pointer border-l-4 ${classData.color || 'border-primary'}`} 
      onClick={onClick}
    >
      <CardContent className="p-4">
        <h4 className="font-medium">{classData.title}</h4>
        <div className="flex items-center justify-between mt-1">
          <p className="text-xs text-muted-foreground">
            {classData.level} | {classData.room}
          </p>
          <p className="text-xs text-muted-foreground">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][classData.day_of_week]} {classData.start_time?.substring(0, 5)} - {classData.end_time?.substring(0, 5)}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
