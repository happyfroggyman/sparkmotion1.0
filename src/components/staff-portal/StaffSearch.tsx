import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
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
import { Textarea } from '@/components/ui/textarea';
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
  Edit,
  MapPin,
  Users,
  Tent,
  Camera,
  Check,
  X
} from 'lucide-react';
import { Class } from '@/types/Class';
import { Camp, Event } from '@/types/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { StudentDetailsDialog } from '@/components/students/StudentDetailsDialog';
import { AttendanceDialog } from '@/components/staff-portal/AttendanceDialog';
import { SkillsTrackingDialog } from '@/components/students/SkillsTrackingDialog';
import { EditStudentPhotoDialog } from '@/components/staff-portal/EditStudentPhotoDialog';
import { getInstructorName } from '@/utils/classDetailsUtils';

export function StaffSearch() {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchType, setSearchType] = useState<'students' | 'classes' | 'camps' | 'events'>('students');
  const [selectedStudent, setSelectedStudent] = useState<any | null>(null);
  const [selectedClass, setSelectedClass] = useState<any | null>(null);
  const [selectedCamp, setSelectedCamp] = useState<Camp | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [showFullProfile, setShowFullProfile] = useState(false);
  const [fullProfileStudent, setFullProfileStudent] = useState<any | null>(null);
  const [showAttendance, setShowAttendance] = useState(false);
  const [attendanceStudent, setAttendanceStudent] = useState<any | null>(null);
  const [showSkillsDialog, setShowSkillsDialog] = useState(false);
  const [skillsStudent, setSkillsStudent] = useState<any | null>(null);
  const [showEditPhotoDialog, setShowEditPhotoDialog] = useState(false);
  const [editPhotoStudent, setEditPhotoStudent] = useState<any | null>(null);
  const { profile } = useAuth();
  const { toast } = useToast();
  const gymId = profile?.gym_id;
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [notesDraft, setNotesDraft] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  useEffect(() => {
    if (selectedStudent) {
      setNotesDraft(selectedStudent.notes || '');
    } else {
      setIsEditingNotes(false);
    }
  }, [selectedStudent]);

  const handleSaveStudentNotes = async () => {
    if (!selectedStudent) return;
    setSavingNotes(true);
    try {
      const { error } = await supabase
        .from('students')
        .update({ notes: notesDraft })
        .eq('id', selectedStudent.id);
      if (error) throw error;
      setSelectedStudent({ ...selectedStudent, notes: notesDraft });
      setIsEditingNotes(false);
      toast({ title: 'Saved', description: 'Notes updated' });
    } catch (err) {
      console.error('Failed to update notes', err);
      toast({ title: 'Error', description: 'Failed to update notes', variant: 'destructive' });
    } finally {
      setSavingNotes(false);
    }
  };
  
  // Fetch students
  const { data: students, isLoading: studentsLoading, error: studentsError } = useQuery({
    queryKey: ['search-students', gymId],
    queryFn: async () => {
      console.log('Fetching students for gym_id:', gymId);
      const { data, error } = await supabase
        .from('students')
        .select('*')
        .eq('gym_id', gymId)
        .order('last_name');
        
      if (error) {
        console.error('Error fetching students:', error);
        throw error;
      }
      console.log('Students fetched:', data?.length || 0);
      return data;
    },
    enabled: searchType === 'students' && !!gymId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
  
  // Fetch classes with age range information
  const { data: classes, isLoading: classesLoading } = useQuery({
    queryKey: ['search-classes', gymId],
    queryFn: async () => {
      console.log('Fetching classes with age ranges for gym_id:', gymId);
      const { data, error } = await supabase
        .from('classes')
        .select('*')
        .eq('gym_id', gymId)
        .order('name');
        
      if (error) {
        console.error('Error fetching classes:', error);
        throw error;
      }
      
      console.log('Classes fetched successfully with age data:', data?.length || 0);
      return data as Class[];
    },
    enabled: searchType === 'classes' && !!gymId
  });

  // Fetch camps
  const { data: camps, isLoading: campsLoading } = useQuery({
    queryKey: ['search-camps', gymId],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('camps')
        .select('*')
        .eq('gym_id', gymId)
        .order('name');
        
      if (error) throw error;
      return data as Camp[];
    },
    enabled: searchType === 'camps' && !!gymId
  });

  // Fetch events
  const { data: events, isLoading: eventsLoading } = useQuery({
    queryKey: ['search-events', gymId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .eq('gym_id', gymId)
        .order('name');
        
      if (error) throw error;
      return data as Event[];
    },
    enabled: searchType === 'events' && !!gymId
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
    
    return cls.name.toLowerCase().includes(searchQuery.toLowerCase());
  });

  // Filter camps based on search query
  const filteredCamps = camps?.filter(camp => {
    if (!searchQuery.trim()) return true;
    
    return camp.name.toLowerCase().includes(searchQuery.toLowerCase());
  });

  // Filter events based on search query
  const filteredEvents = events?.filter(event => {
    if (!searchQuery.trim()) return true;
    
    return event.name.toLowerCase().includes(searchQuery.toLowerCase());
  });

  // Helper function to format age range
  const getAgeRange = (minAge: number | null, maxAge: number | null): string => {
    if (minAge !== null && maxAge !== null) {
      return `${minAge}-${maxAge} years`;
    } else if (minAge !== null) {
      return `${minAge}+ years`;
    } else if (maxAge !== null) {
      return `Up to ${maxAge} years`;
    }
    return 'All ages';
  };
  
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Search</CardTitle>
          <CardDescription>
            Search for students, classes, camps, or events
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
              
              <Tabs value={searchType} onValueChange={(v) => setSearchType(v as 'students' | 'classes' | 'camps' | 'events')}>
                <TabsList>
                  <TabsTrigger value="students">Students</TabsTrigger>
                  <TabsTrigger value="classes">Classes</TabsTrigger>
                  <TabsTrigger value="camps">Camps</TabsTrigger>
                  <TabsTrigger value="events">Events</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
            
            <ScrollArea className="h-[400px]">
              {searchType === 'students' && (
                <div className="space-y-2">
                  {studentsLoading ? (
                    <div className="text-center py-10">
                      <div className="text-sm text-muted-foreground">Loading students...</div>
                    </div>
                  ) : studentsError ? (
                    <div className="flex flex-col items-center justify-center py-10 text-center">
                      <AlertTriangle className="h-10 w-10 text-red-500 mb-4" />
                      <h3 className="text-lg font-medium mb-2 text-red-600">Error Loading Students</h3>
                      <p className="text-sm text-muted-foreground">
                        Unable to load students. Please try again.
                      </p>
                    </div>
                  ) : filteredStudents && filteredStudents.length > 0 ? (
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
                      <h3 className="text-lg font-medium mb-2">
                        {students && students.length === 0 ? "No Students Found in Your Gym" : "No Students Match Your Search"}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {students && students.length === 0 
                          ? "No students have been added to your gym yet." 
                          : searchQuery 
                          ? "Try adjusting your search term" 
                          : "Enter a search term to find students"
                        }
                      </p>
                    </div>
                  )}
                </div>
              )}
              
              {searchType === 'classes' && (
                <div className="space-y-2">
                  {classesLoading ? (
                    <div className="text-center py-10">Loading classes...</div>
                  ) : filteredClasses && filteredClasses.length > 0 ? (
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

              {searchType === 'camps' && (
                <div className="space-y-2">
                  {campsLoading ? (
                    <div className="text-center py-10">Loading camps...</div>
                  ) : filteredCamps && filteredCamps.length > 0 ? (
                    filteredCamps.map(camp => (
                      <SearchCampCard 
                        key={camp.id} 
                        camp={camp} 
                        onClick={() => setSelectedCamp(camp)} 
                      />
                    ))
                  ) : (
                    <div className="flex flex-col items-center justify-center py-10 text-center">
                      <Tent className="h-10 w-10 text-muted-foreground mb-4" />
                      <h3 className="text-lg font-medium mb-2">No Camps Found</h3>
                      <p className="text-sm text-muted-foreground">
                        {searchQuery ? "Try adjusting your search term" : "Enter a search term to find camps"}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {searchType === 'events' && (
                <div className="space-y-2">
                  {eventsLoading ? (
                    <div className="text-center py-10">Loading events...</div>
                  ) : filteredEvents && filteredEvents.length > 0 ? (
                    filteredEvents.map(event => (
                      <SearchEventCard 
                        key={event.id} 
                        event={event} 
                        onClick={() => setSelectedEvent(event)} 
                      />
                    ))
                  ) : (
                    <div className="flex flex-col items-center justify-center py-10 text-center">
                      <Calendar className="h-10 w-10 text-muted-foreground mb-4" />
                      <h3 className="text-lg font-medium mb-2">No Events Found</h3>
                      <p className="text-sm text-muted-foreground">
                        {searchQuery ? "Try adjusting your search term" : "Enter a search term to find events"}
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
                  <AvatarImage 
                    src={selectedStudent.avatar_url} 
                    alt={`${selectedStudent.first_name} ${selectedStudent.last_name}`}
                  />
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
                      {!isEditingNotes ? (
                        <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => setIsEditingNotes(true)} aria-label="Edit notes">
                          <Edit className="h-3 w-3" />
                        </Button>
                      ) : (
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => { setIsEditingNotes(false); setNotesDraft(selectedStudent?.notes || ''); }} disabled={savingNotes} aria-label="Cancel edit">
                            <X className="h-3 w-3" />
                          </Button>
                          <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={handleSaveStudentNotes} disabled={savingNotes} aria-label="Save notes">
                            <Check className="h-3 w-3" />
                          </Button>
                        </div>
                      )}
                    </div>
                    {isEditingNotes ? (
                      <Textarea
                        value={notesDraft}
                        onChange={(e) => setNotesDraft(e.target.value)}
                        placeholder="Add notes about this student..."
                      />
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        {selectedStudent.notes || 'No notes available for this student.'}
                      </p>
                    )}
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-3 pt-2">
                <Button 
                  variant="outline" 
                  className="gap-2"
                  onClick={() => {
                    setFullProfileStudent(selectedStudent);
                    setShowFullProfile(true);
                    setSelectedStudent(null); // Close current dialog
                  }}
                >
                  <FileText className="h-4 w-4" />
                  View Full Profile
                </Button>
                
                <Button 
                  variant="outline" 
                  className="gap-2"
                  onClick={() => {
                    setAttendanceStudent(selectedStudent);
                    setShowAttendance(true);
                    setSelectedStudent(null); // Close current dialog
                  }}
                >
                  <Calendar className="h-4 w-4" />
                  Attendance
                </Button>
                
                <Button 
                  className="gap-2"
                  onClick={() => {
                    console.log('=== SKILLS BUTTON CLICKED IN STAFF SEARCH ===');
                    setSkillsStudent(selectedStudent);
                    setShowSkillsDialog(true);
                    setSelectedStudent(null); // Close current dialog
                  }}
                >
                  <Dumbbell className="h-4 w-4" />
                  Skills
                </Button>
                
                <Button 
                  variant="outline"
                  className="gap-2"
                  onClick={() => {
                    console.log('=== EDIT PHOTO BUTTON CLICKED ===');
                    setEditPhotoStudent(selectedStudent);
                    setShowEditPhotoDialog(true);
                    setSelectedStudent(null); // Close current dialog
                  }}
                >
                  <Camera className="h-4 w-4" />
                  Edit Photo
                </Button>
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
              <div className={`p-4 rounded-md bg-primary/10`}>
                <h3 className="text-lg font-medium">
                  {selectedClass.name}
                </h3>
                <InstructorDisplayInline instructorId={selectedClass.instructor} /> | {selectedClass.max_students} max students
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-sm font-medium">Schedule</p>
                  <p className="text-sm">Day: {selectedClass.day_of_week}</p>
                  <p className="text-sm">
                    Time: {selectedClass.start_time?.substring(0, 5)} - {selectedClass.end_time?.substring(0, 5)}
                  </p>
                </div>
                
                <div className="space-y-1">
                  <p className="text-sm font-medium">Capacity</p>
                  <p className="text-sm">{selectedClass.max_students} students</p>
                </div>
                
                <div className="space-y-1">
                  <p className="text-sm font-medium">Age Range</p>
                  <p className="text-sm font-medium text-muted-foreground">
                    {getAgeRange(selectedClass.min_age, selectedClass.max_age)}
                  </p>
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

      {/* Camp Details Dialog */}
      <Dialog open={!!selectedCamp} onOpenChange={(open) => !open && setSelectedCamp(null)}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Camp Details</DialogTitle>
            <DialogDescription>
              View camp information
            </DialogDescription>
          </DialogHeader>
          
          {selectedCamp && (
            <div className="space-y-4">
              <div className="p-4 rounded-md bg-green-50 border-l-4 border-green-500">
                <h3 className="text-lg font-medium text-green-800">
                  {selectedCamp.name}
                </h3>
                <p className="text-sm text-green-600">{selectedCamp.description}</p>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-sm font-medium">Duration</p>
                  <p className="text-sm">
                    {format(new Date(selectedCamp.start_date), 'MMM d, yyyy')} - {format(new Date(selectedCamp.end_date), 'MMM d, yyyy')}
                  </p>
                </div>
                
                <div className="space-y-1">
                  <p className="text-sm font-medium">Enrollment</p>
                  <p className="text-sm">{selectedCamp.enrolled} / {selectedCamp.capacity} enrolled</p>
                </div>
              </div>
              
              <div className="space-y-1">
                <p className="text-sm font-medium">Created</p>
                <p className="text-sm">{format(new Date(selectedCamp.created_at), 'MMM d, yyyy h:mm a')}</p>
              </div>
              
              <div className="flex justify-end">
                <Button className="gap-2">
                  <Users className="h-4 w-4" />
                  View Participants
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Event Details Dialog */}
      <Dialog open={!!selectedEvent} onOpenChange={(open) => !open && setSelectedEvent(null)}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Event Details</DialogTitle>
            <DialogDescription>
              View event information
            </DialogDescription>
          </DialogHeader>
          
          {selectedEvent && (
            <div className="space-y-4">
              <div className="p-4 rounded-md bg-blue-50 border-l-4 border-blue-500">
                <h3 className="text-lg font-medium text-blue-800">
                  {selectedEvent.name}
                </h3>
                <p className="text-sm text-blue-600">{selectedEvent.description}</p>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-sm font-medium">Date & Time</p>
                  <p className="text-sm">{format(new Date(selectedEvent.date), 'MMM d, yyyy')}</p>
                  <p className="text-sm">
                    {format(new Date(`2000-01-01T${selectedEvent.start_time}`), 'h:mm a')} - {format(new Date(`2000-01-01T${selectedEvent.end_time}`), 'h:mm a')}
                  </p>
                </div>
                
                <div className="space-y-1">
                  <p className="text-sm font-medium">Location</p>
                  <p className="text-sm">{selectedEvent.location}</p>
                </div>
              </div>
              
              <div className="space-y-1">
                <p className="text-sm font-medium">Max Participants</p>
                <p className="text-sm">{selectedEvent.max_participants} people</p>
              </div>
              
              {selectedEvent.created_at && (
                <div className="space-y-1">
                  <p className="text-sm font-medium">Created</p>
                  <p className="text-sm">{format(new Date(selectedEvent.created_at), 'MMM d, yyyy h:mm a')}</p>
                </div>
              )}
              
              <div className="flex justify-end">
                <Button className="gap-2">
                  <MapPin className="h-4 w-4" />
                  View Location
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      
      {/* Full Student Profile Dialog */}
      <StudentDetailsDialog
        student={fullProfileStudent}
        isOpen={showFullProfile}
        onClose={() => {
          setShowFullProfile(false);
          setFullProfileStudent(null);
        }}
      />
      
      {/* Attendance Dialog */}
      <AttendanceDialog
        student={attendanceStudent}
        isOpen={showAttendance}
        onClose={() => {
          setShowAttendance(false);
          setAttendanceStudent(null);
        }}
      />
      
      {/* Skills Tracking Dialog */}
      {skillsStudent && (
        <SkillsTrackingDialog
          studentId={skillsStudent.id}
          studentName={`${skillsStudent.first_name} ${skillsStudent.last_name}`}
          isOpen={showSkillsDialog}
          onClose={() => {
            console.log('=== CLOSING SKILLS DIALOG IN STAFF SEARCH ===');
            setShowSkillsDialog(false);
            setSkillsStudent(null);
          }}
        />
      )}
      
      {/* Edit Student Photo Dialog */}
      {editPhotoStudent && (
        <EditStudentPhotoDialog
          studentId={editPhotoStudent.id}
          studentName={`${editPhotoStudent.first_name} ${editPhotoStudent.last_name}`}
          currentAvatarUrl={editPhotoStudent.avatar_url}
          isOpen={showEditPhotoDialog}
          onClose={() => {
            console.log('=== CLOSING EDIT PHOTO DIALOG ===');
            setShowEditPhotoDialog(false);
            setEditPhotoStudent(null);
          }}
        />
      )}
    </div>
  );
}

function SearchStudentCard({ student, onClick }: { student: any; onClick: () => void }) {
  return (
    <Card className="hover:bg-accent transition-colors cursor-pointer" onClick={onClick}>
      <CardContent className="p-4 flex items-center gap-4">
        <Avatar className="h-10 w-10">
          <AvatarImage 
            src={student.avatar_url} 
            alt={`${student.first_name} ${student.last_name}`}
          />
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
          {/* Medical badge removed as requested */}
        </div>
      </CardContent>
    </Card>
  );
}

function SearchClassCard({ classData, onClick }: { classData: any; onClick: () => void }) {
  const { data: instructorName, isLoading: instructorLoading } = useQuery({
    queryKey: ['instructor-name', classData.instructor],
    queryFn: async () => {
      if (!classData.instructor) return 'Not assigned';
      try {
        return await getInstructorName(classData.instructor);
      } catch (error) {
        console.error('Error fetching instructor name:', error);
        return 'Unknown instructor';
      }
    },
    enabled: !!classData.instructor
  });

  return (
    <Card 
      className="hover:bg-accent transition-colors cursor-pointer border-l-4 border-primary" 
      onClick={onClick}
    >
      <CardContent className="p-4">
        <h4 className="font-medium">{classData.name}</h4>
        <div className="flex items-center justify-between mt-1">
          <p className="text-xs text-muted-foreground">
            {instructorLoading ? 'Loading...' : instructorName || 'Not assigned'} | {classData.max_students} max
          </p>
          <p className="text-xs text-muted-foreground">
            {classData.day_of_week} {classData.start_time?.substring(0, 5)} - {classData.end_time?.substring(0, 5)}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function SearchCampCard({ camp, onClick }: { camp: Camp; onClick: () => void }) {
  return (
    <Card 
      className="hover:bg-accent transition-colors cursor-pointer border-l-4 border-green-500" 
      onClick={onClick}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h4 className="font-medium text-green-800">{camp.name}</h4>
            <p className="text-xs text-muted-foreground mt-1">
              {format(new Date(camp.start_date), 'MMM d')} - {format(new Date(camp.end_date), 'MMM d, yyyy')}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="bg-green-50 text-green-700">
              <Users className="h-3 w-3 mr-1" />
              {camp.enrolled}/{camp.capacity}
            </Badge>
          </div>
        </div>
        {camp.description && (
          <p className="text-xs text-muted-foreground mt-2 line-clamp-2">
            {camp.description}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function SearchEventCard({ event, onClick }: { event: Event; onClick: () => void }) {
  return (
    <Card 
      className="hover:bg-accent transition-colors cursor-pointer border-l-4 border-blue-500" 
      onClick={onClick}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h4 className="font-medium text-blue-800">{event.name}</h4>
            <p className="text-xs text-muted-foreground mt-1">
              {format(new Date(event.date), 'MMM d, yyyy')} • {format(new Date(`2000-01-01T${event.start_time}`), 'h:mm a')}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="bg-blue-50 text-blue-700">
              <MapPin className="h-3 w-3 mr-1" />
              {event.location}
            </Badge>
          </div>
        </div>
        {event.description && (
          <p className="text-xs text-muted-foreground mt-2 line-clamp-2">
            {event.description}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function InstructorDisplayInline({ instructorId }: { instructorId: string }) {
  const { data: instructorName, isLoading } = useQuery({
    queryKey: ['instructor-name', instructorId],
    queryFn: async () => {
      if (!instructorId) return 'Not assigned';
      try {
        return await getInstructorName(instructorId);
      } catch (error) {
        console.error('Error fetching instructor name:', error);
        return 'Unknown instructor';
      }
    },
    enabled: !!instructorId
  });

  return (
    <span className="text-sm">
      {isLoading ? 'Loading...' : instructorName || 'Not assigned'}
    </span>
  );
}
