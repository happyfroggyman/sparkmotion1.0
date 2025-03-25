
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { 
  Calendar, 
  Plus,
  Trash2,
  RotateCw,
  Brain,
  AlertCircle
} from 'lucide-react';
import { format } from 'date-fns';
import { 
  Card, 
  CardContent, 
  CardFooter
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Dialog, 
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';

interface Class {
  id: string;
  title: string;
  instructor_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  capacity: number;
  room: string;
  level: string;
  color: string;
  created_at?: string;
}

interface DatabaseClass {
  id: string;
  name: string;
  schedule: string;
  gym_id: string;
  created_at: string;
  // Fields from the classes table
  day_of_week: number;
  instructor_id: string;
  capacity: number;
  room: string;
  color: string;
  title: string;
  level: string;
  start_time: string;
  end_time: string;
}

interface Instructor {
  id: string;
  first_name: string;
  last_name: string;
  role: string;
}

const DAYS_OF_WEEK = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'
];

const COLORS = [
  { value: 'bg-gym-blue', label: 'Blue' },
  { value: 'bg-gym-purple', label: 'Purple' },
  { value: 'bg-gym-coral', label: 'Coral' },
  { value: 'bg-green-500', label: 'Green' },
  { value: 'bg-amber-500', label: 'Amber' },
  { value: 'bg-rose-500', label: 'Rose' },
];

export function ClassScheduler() {
  const [isAddingClass, setIsAddingClass] = useState(false);
  const [selectedClass, setSelectedClass] = useState<Class | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [optimizing, setOptimizing] = useState(false);
  const [newClass, setNewClass] = useState({
    title: '',
    instructor_id: '',
    day_of_week: '1',
    start_time: '09:00',
    end_time: '10:00',
    capacity: '10',
    room: 'Main Gym',
    level: 'Beginner',
    color: 'bg-gym-blue'
  });
  
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { gymData } = useAuth();
  
  // Fetch classes
  const { data: classes, isLoading: classesLoading } = useQuery({
    queryKey: ['classes'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('classes')
        .select('*')
        .order('day_of_week', { ascending: true });
        
      if (error) {
        console.error("Error fetching classes:", error);
        throw error;
      }
      
      return data as Class[];
    }
  });
  
  // Fetch instructors (staff with roles 'instructor' or 'coach')
  const { data: instructors, isLoading: instructorsLoading } = useQuery({
    queryKey: ['instructors'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('staff')
        .select('id, first_name, last_name, role')
        .or('role.eq.instructor,role.eq.coach')
        .order('last_name');
        
      if (error) {
        console.error("Error fetching instructors:", error);
        return [];
      }
      
      return data as Instructor[];
    }
  });
  
  // Add class mutation
  const addClassMutation = useMutation({
    mutationFn: async (classData: Omit<Class, 'id' | 'created_at'>) => {
      if (!gymData) {
        throw new Error("No gym data available");
      }
      
      // Create database-compatible format
      const dbClassData = {
        title: classData.title,
        name: classData.title, // For the database schema
        schedule: `${DAYS_OF_WEEK[classData.day_of_week]} ${classData.start_time}-${classData.end_time}`, // For the database schema
        gym_id: gymData.id,
        instructor_id: classData.instructor_id,
        day_of_week: classData.day_of_week,
        start_time: classData.start_time,
        end_time: classData.end_time,
        capacity: classData.capacity,
        room: classData.room,
        level: classData.level,
        color: classData.color
      };
      
      const { error } = await supabase
        .from('classes')
        .insert([dbClassData]);
        
      if (error) {
        console.error("Error adding class:", error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['classes'] });
      setIsAddingClass(false);
      setNewClass({
        title: '',
        instructor_id: '',
        day_of_week: '1',
        start_time: '09:00',
        end_time: '10:00',
        capacity: '10',
        room: 'Main Gym',
        level: 'Beginner',
        color: 'bg-gym-blue'
      });
      toast({
        title: "Class added",
        description: "New class has been added to the schedule",
      });
    },
    onError: () => {
      toast({
        title: "Error adding class",
        description: "There was a problem adding the class",
        variant: "destructive",
      });
    }
  });
  
  // Delete class mutation
  const deleteClassMutation = useMutation({
    mutationFn: async (classId: string) => {
      const { error } = await supabase
        .from('classes')
        .delete()
        .eq('id', classId);
        
      if (error) {
        console.error("Error deleting class:", error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['classes'] });
      setSelectedClass(null);
      setShowDeleteDialog(false);
      toast({
        title: "Class deleted",
        description: "The class has been removed from the schedule",
      });
    },
    onError: () => {
      toast({
        title: "Error deleting class",
        description: "There was a problem deleting the class",
        variant: "destructive",
      });
    }
  });
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const formattedClass = {
      title: newClass.title,
      instructor_id: newClass.instructor_id,
      day_of_week: parseInt(newClass.day_of_week),
      start_time: newClass.start_time,
      end_time: newClass.end_time,
      capacity: parseInt(newClass.capacity),
      room: newClass.room,
      level: newClass.level,
      color: newClass.color
    };
    
    addClassMutation.mutate(formattedClass);
  };
  
  const handleDelete = () => {
    if (selectedClass) {
      deleteClassMutation.mutate(selectedClass.id);
    }
  };
  
  const handleOptimize = () => {
    setOptimizing(true);
    
    // Simulate AI optimization with a timeout
    setTimeout(() => {
      toast({
        title: "Schedule Optimized",
        description: "AI has optimized the schedule for better resource utilization",
      });
      setOptimizing(false);
    }, 2000);
  };
  
  const getInstructorName = (instructorId: string) => {
    const instructor = instructors?.find(i => i.id === instructorId);
    return instructor ? `${instructor.first_name} ${instructor.last_name}` : 'Unknown';
  };
  
  // Group classes by day of week
  const classesByDay = classes ? DAYS_OF_WEEK.map((day, index) => {
    return {
      day,
      classes: classes.filter(cls => cls.day_of_week === index)
    };
  }) : [];
  
  if (classesLoading || instructorsLoading) {
    return (
      <div className="space-y-6">
        {Array(7).fill(0).map((_, i) => (
          <div key={i}>
            <Skeleton className="h-8 w-32 mb-2" />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between gap-4 mb-6">
        <Button
          onClick={() => setIsAddingClass(true)}
          className="flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Add New Class
        </Button>
        <Button
          variant="outline"
          onClick={handleOptimize}
          disabled={optimizing}
          className="flex items-center gap-2"
        >
          {optimizing ? (
            <RotateCw className="h-4 w-4 animate-spin" />
          ) : (
            <Brain className="h-4 w-4" />
          )}
          <span>Optimize Schedule</span>
        </Button>
      </div>
      
      {classesByDay.map(({ day, classes: dayClasses }) => (
        <div key={day} className="mb-8">
          <h3 className="font-medium text-lg mb-4">{day}</h3>
          {dayClasses.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {dayClasses.map(cls => (
                <Card 
                  key={cls.id}
                  className={`border-l-4 ${cls.color} cursor-pointer hover:shadow-md transition-shadow`}
                  onClick={() => setSelectedClass(cls)}
                >
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-bold text-lg">{cls.title}</h4>
                        <p className="text-sm text-muted-foreground">
                          {format(new Date(`2023-01-01T${cls.start_time}`), 'h:mm a')} - 
                          {format(new Date(`2023-01-01T${cls.end_time}`), 'h:mm a')}
                        </p>
                      </div>
                      <Badge>{cls.level}</Badge>
                    </div>
                    <div className="mt-2 text-sm">
                      <p>Instructor: {getInstructorName(cls.instructor_id)}</p>
                      <p>Room: {cls.room}</p>
                    </div>
                  </CardContent>
                  <CardFooter className="bg-muted/30 px-4 py-2 text-xs text-muted-foreground">
                    Capacity: {cls.capacity} students
                  </CardFooter>
                </Card>
              ))}
            </div>
          ) : (
            <div className="bg-muted/30 rounded-lg p-6 text-center">
              <Calendar className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
              <p className="text-muted-foreground">No classes scheduled for {day}</p>
            </div>
          )}
        </div>
      ))}
      
      {/* Add Class Dialog */}
      <Dialog open={isAddingClass} onOpenChange={setIsAddingClass}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Class</DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleSubmit}>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="title">Class Title</Label>
                <Input
                  id="title"
                  value={newClass.title}
                  onChange={(e) => setNewClass({ ...newClass, title: e.target.value })}
                  required
                />
              </div>
              
              <div className="grid gap-2">
                <Label htmlFor="instructor">Instructor</Label>
                <Select 
                  value={newClass.instructor_id} 
                  onValueChange={(value) => setNewClass({ ...newClass, instructor_id: value })}
                  required
                >
                  <SelectTrigger id="instructor">
                    <SelectValue placeholder="Select an instructor" />
                  </SelectTrigger>
                  <SelectContent>
                    {instructors?.map((instructor) => (
                      <SelectItem key={instructor.id} value={instructor.id}>
                        {instructor.first_name} {instructor.last_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="grid gap-2">
                <Label htmlFor="day_of_week">Day of Week</Label>
                <Select 
                  value={newClass.day_of_week} 
                  onValueChange={(value) => setNewClass({ ...newClass, day_of_week: value })}
                >
                  <SelectTrigger id="day_of_week">
                    <SelectValue placeholder="Select day" />
                  </SelectTrigger>
                  <SelectContent>
                    {DAYS_OF_WEEK.map((day, index) => (
                      <SelectItem key={day} value={index.toString()}>
                        {day}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="start_time">Start Time</Label>
                  <Input
                    id="start_time"
                    type="time"
                    value={newClass.start_time}
                    onChange={(e) => setNewClass({ ...newClass, start_time: e.target.value })}
                    required
                  />
                </div>
                
                <div className="grid gap-2">
                  <Label htmlFor="end_time">End Time</Label>
                  <Input
                    id="end_time"
                    type="time"
                    value={newClass.end_time}
                    onChange={(e) => setNewClass({ ...newClass, end_time: e.target.value })}
                    required
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="room">Room</Label>
                  <Input
                    id="room"
                    value={newClass.room}
                    onChange={(e) => setNewClass({ ...newClass, room: e.target.value })}
                    required
                  />
                </div>
                
                <div className="grid gap-2">
                  <Label htmlFor="capacity">Capacity</Label>
                  <Input
                    id="capacity"
                    type="number"
                    min="1"
                    value={newClass.capacity}
                    onChange={(e) => setNewClass({ ...newClass, capacity: e.target.value })}
                    required
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="level">Level</Label>
                  <Select 
                    value={newClass.level} 
                    onValueChange={(value) => setNewClass({ ...newClass, level: value })}
                  >
                    <SelectTrigger id="level">
                      <SelectValue placeholder="Select level" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Beginner">Beginner</SelectItem>
                      <SelectItem value="Intermediate">Intermediate</SelectItem>
                      <SelectItem value="Advanced">Advanced</SelectItem>
                      <SelectItem value="All Levels">All Levels</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="grid gap-2">
                  <Label htmlFor="color">Color</Label>
                  <Select 
                    value={newClass.color} 
                    onValueChange={(value) => setNewClass({ ...newClass, color: value })}
                  >
                    <SelectTrigger id="color">
                      <SelectValue placeholder="Select color" />
                    </SelectTrigger>
                    <SelectContent>
                      {COLORS.map((color) => (
                        <SelectItem key={color.value} value={color.value}>
                          {color.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            
            <DialogFooter>
              <Button type="submit">Save Class</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      
      {/* Class Details Dialog */}
      <Dialog open={!!selectedClass} onOpenChange={(open) => !open && setSelectedClass(null)}>
        {selectedClass && (
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{selectedClass.title}</DialogTitle>
            </DialogHeader>
            
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="text-sm font-medium mb-1">Day</h4>
                  <p>{DAYS_OF_WEEK[selectedClass.day_of_week]}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium mb-1">Time</h4>
                  <p>
                    {format(new Date(`2023-01-01T${selectedClass.start_time}`), 'h:mm a')} - 
                    {format(new Date(`2023-01-01T${selectedClass.end_time}`), 'h:mm a')}
                  </p>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="text-sm font-medium mb-1">Instructor</h4>
                  <p>{getInstructorName(selectedClass.instructor_id)}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium mb-1">Room</h4>
                  <p>{selectedClass.room}</p>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="text-sm font-medium mb-1">Level</h4>
                  <Badge>{selectedClass.level}</Badge>
                </div>
                <div>
                  <h4 className="text-sm font-medium mb-1">Capacity</h4>
                  <p>{selectedClass.capacity} students</p>
                </div>
              </div>
            </div>
            
            <DialogFooter>
              <Button 
                variant="destructive" 
                onClick={() => setShowDeleteDialog(true)}
                className="flex items-center gap-2"
              >
                <Trash2 className="h-4 w-4" />
                Delete Class
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
      
      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this class from the schedule.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
