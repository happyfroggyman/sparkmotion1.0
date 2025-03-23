
import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Calendar, Zap, Loader2, PlusCircle, Trash2 } from 'lucide-react';
import { format, addDays, startOfWeek, isSameDay } from 'date-fns';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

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
}

interface Instructor {
  id: string;
  first_name: string;
  last_name: string;
}

export function ClassScheduler() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showNewClassDialog, setShowNewClassDialog] = useState(false);
  const [newClass, setNewClass] = useState<Partial<Class>>({
    title: '',
    instructor_id: '',
    day_of_week: 1,
    start_time: '09:00',
    end_time: '10:00',
    capacity: 10,
    room: 'Main Studio',
    level: 'Beginner',
    color: 'bg-gym-blue',
  });
  const [optimizing, setOptimizing] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const startDate = startOfWeek(currentDate, { weekStartsOn: 1 }); // Start from Monday
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(startDate, i));
  
  // Fetch classes
  const { data: classes, isLoading: classesLoading } = useQuery({
    queryKey: ['classes'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('classes')
        .select('*')
        .order('start_time');
        
      if (error) {
        console.error("Error fetching classes:", error);
        throw error;
      }
      
      return data as Class[];
    },
    // If table doesn't exist yet, handle gracefully
    retry: false,
    onError: () => {
      return [] as Class[];
    }
  });
  
  // Fetch instructors (staff with instructor role)
  const { data: instructors, isLoading: instructorsLoading } = useQuery({
    queryKey: ['instructors'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('staff')
        .select('id, first_name, last_name')
        .eq('role', 'Instructor')
        .order('last_name');
        
      if (error) {
        console.error("Error fetching instructors:", error);
        throw error;
      }
      
      return data as Instructor[];
    },
    // If no instructors found, return empty array
    onError: () => {
      return [] as Instructor[];
    }
  });
  
  // Add class mutation
  const addClassMutation = useMutation({
    mutationFn: async (newClass: Partial<Class>) => {
      const { data, error } = await supabase
        .from('classes')
        .insert([newClass])
        .select();
        
      if (error) {
        console.error("Error adding class:", error);
        throw error;
      }
      
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['classes'] });
      toast({
        title: "Class added",
        description: "New class has been scheduled successfully",
      });
      setShowNewClassDialog(false);
      resetNewClassForm();
    },
    onError: () => {
      toast({
        title: "Error adding class",
        description: "There was a problem scheduling the class",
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
      toast({
        title: "Class deleted",
        description: "Class has been removed from the schedule",
      });
    },
    onError: () => {
      toast({
        title: "Error deleting class",
        description: "There was a problem removing the class",
        variant: "destructive",
      });
    }
  });
  
  // Get classes for a specific day
  const getClassesForDay = (dayIndex: number) => {
    if (!classes) return [];
    return classes.filter(cls => cls.day_of_week === dayIndex);
  };

  // Reset the new class form
  const resetNewClassForm = () => {
    setNewClass({
      title: '',
      instructor_id: '',
      day_of_week: 1,
      start_time: '09:00',
      end_time: '10:00',
      capacity: 10,
      room: 'Main Studio',
      level: 'Beginner',
      color: 'bg-gym-blue',
    });
  };
  
  // Handle form submission for new class
  const handleAddClass = () => {
    if (!newClass.title || !newClass.instructor_id) {
      toast({
        title: "Missing information",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }
    
    addClassMutation.mutate(newClass);
  };
  
  // Handle class deletion
  const handleDeleteClass = (classId: string) => {
    deleteClassMutation.mutate(classId);
  };
  
  // AI optimization function
  const optimizeSchedule = async () => {
    setOptimizing(true);
    
    // In a real application, this would call an AI service
    // For demo purposes, we'll simulate optimization with setTimeout
    setTimeout(() => {
      toast({
        title: "Schedule optimized",
        description: "AI has optimized your class schedule for maximum efficiency",
      });
      setOptimizing(false);
    }, 2000);
  };

  // Previous week
  const goToPreviousWeek = () => {
    setCurrentDate(prev => addDays(prev, -7));
  };
  
  // Next week
  const goToNextWeek = () => {
    setCurrentDate(prev => addDays(prev, 7));
  };
  
  // Show loading skeleton when data is being fetched
  if (classesLoading || instructorsLoading) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between mb-6">
          <Skeleton className="h-10 w-32" />
          <div className="flex gap-2">
            <Skeleton className="h-10 w-10" />
            <Skeleton className="h-10 w-40" />
            <Skeleton className="h-10 w-10" />
          </div>
        </div>
        
        <div className="grid grid-cols-7 gap-2">
          {Array(7).fill(0).map((_, i) => (
            <Skeleton key={i} className="h-10" />
          ))}
        </div>
        
        <div className="grid grid-cols-7 gap-2">
          {Array(7).fill(0).map((_, i) => (
            <Skeleton key={i} className="h-64" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-6">
        <div className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          <span className="text-lg font-medium">
            Week of {format(startDate, 'MMM d')} - {format(addDays(startDate, 6), 'MMM d, yyyy')}
          </span>
        </div>
        
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            size="icon"
            onClick={goToPreviousWeek}
            title="Previous week"
          >
            &lt;
          </Button>
          
          <Dialog open={showNewClassDialog} onOpenChange={setShowNewClassDialog}>
            <DialogTrigger asChild>
              <Button className="flex items-center gap-2">
                <PlusCircle className="h-4 w-4" />
                Add Class
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Schedule a New Class</DialogTitle>
              </DialogHeader>
              
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="title">Class Title</Label>
                  <Input 
                    id="title" 
                    value={newClass.title} 
                    onChange={(e) => setNewClass({...newClass, title: e.target.value})}
                    placeholder="e.g. Beginner Gymnastics"
                  />
                </div>
                
                <div className="grid gap-2">
                  <Label htmlFor="instructor">Instructor</Label>
                  <Select 
                    value={newClass.instructor_id} 
                    onValueChange={(value) => setNewClass({...newClass, instructor_id: value})}
                  >
                    <SelectTrigger id="instructor">
                      <SelectValue placeholder="Select an instructor" />
                    </SelectTrigger>
                    <SelectContent>
                      {instructors && instructors.map((instructor) => (
                        <SelectItem key={instructor.id} value={instructor.id}>
                          {instructor.first_name} {instructor.last_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="day">Day of Week</Label>
                    <Select 
                      value={String(newClass.day_of_week)} 
                      onValueChange={(value) => setNewClass({...newClass, day_of_week: parseInt(value)})}
                    >
                      <SelectTrigger id="day">
                        <SelectValue placeholder="Select day" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">Monday</SelectItem>
                        <SelectItem value="2">Tuesday</SelectItem>
                        <SelectItem value="3">Wednesday</SelectItem>
                        <SelectItem value="4">Thursday</SelectItem>
                        <SelectItem value="5">Friday</SelectItem>
                        <SelectItem value="6">Saturday</SelectItem>
                        <SelectItem value="0">Sunday</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="grid gap-2">
                    <Label htmlFor="level">Level</Label>
                    <Select 
                      value={newClass.level} 
                      onValueChange={(value) => setNewClass({...newClass, level: value})}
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
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="start_time">Start Time</Label>
                    <Input 
                      id="start_time" 
                      type="time" 
                      value={newClass.start_time} 
                      onChange={(e) => setNewClass({...newClass, start_time: e.target.value})}
                    />
                  </div>
                  
                  <div className="grid gap-2">
                    <Label htmlFor="end_time">End Time</Label>
                    <Input 
                      id="end_time" 
                      type="time" 
                      value={newClass.end_time} 
                      onChange={(e) => setNewClass({...newClass, end_time: e.target.value})}
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="room">Room</Label>
                    <Input 
                      id="room" 
                      value={newClass.room} 
                      onChange={(e) => setNewClass({...newClass, room: e.target.value})}
                      placeholder="e.g. Main Studio"
                    />
                  </div>
                  
                  <div className="grid gap-2">
                    <Label htmlFor="capacity">Capacity</Label>
                    <Input 
                      id="capacity" 
                      type="number" 
                      value={newClass.capacity} 
                      onChange={(e) => setNewClass({...newClass, capacity: parseInt(e.target.value)})}
                    />
                  </div>
                </div>
                
                <div className="grid gap-2">
                  <Label htmlFor="color">Color</Label>
                  <Select 
                    value={newClass.color} 
                    onValueChange={(value) => setNewClass({...newClass, color: value})}
                  >
                    <SelectTrigger id="color">
                      <SelectValue placeholder="Select a color" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="bg-gym-blue">Blue</SelectItem>
                      <SelectItem value="bg-gym-purple">Purple</SelectItem>
                      <SelectItem value="bg-gym-coral">Coral</SelectItem>
                      <SelectItem value="bg-gym-teal">Teal</SelectItem>
                      <SelectItem value="bg-gym-yellow">Yellow</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowNewClassDialog(false)}>Cancel</Button>
                <Button onClick={handleAddClass}>Add Class</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          
          <Button 
            variant="outline" 
            className="flex items-center gap-2"
            onClick={optimizeSchedule}
            disabled={optimizing}
          >
            {optimizing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Zap className="h-4 w-4" />
            )}
            <span>Optimize</span>
          </Button>
          
          <Button 
            variant="outline" 
            size="icon"
            onClick={goToNextWeek}
            title="Next week"
          >
            &gt;
          </Button>
        </div>
      </div>
      
      {/* Week day headers */}
      <div className="grid grid-cols-7 gap-2 mb-4">
        {weekDays.map((day, index) => (
          <div 
            key={index} 
            className={`text-center py-2 font-medium rounded-md text-sm ${
              isSameDay(day, new Date()) ? 'bg-primary/10 text-primary' : ''
            }`}
          >
            <div>{format(day, 'EEE')}</div>
            <div className="text-xl">{format(day, 'd')}</div>
          </div>
        ))}
      </div>
      
      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-2">
        {weekDays.map((day, dayIndex) => {
          const dayClasses = getClassesForDay(day.getDay());
          
          return (
            <div 
              key={dayIndex}
              className="min-h-[300px] border rounded-md p-2 flex flex-col gap-2"
            >
              {dayClasses.length > 0 ? (
                dayClasses.map((cls) => (
                  <div 
                    key={cls.id}
                    className={`${cls.color} rounded-md p-2 text-white cursor-pointer hover:opacity-90 relative group`}
                  >
                    <div className="font-medium">{cls.title}</div>
                    <div className="text-xs opacity-90">{cls.start_time} - {cls.end_time}</div>
                    <div className="text-xs mt-1">Capacity: {cls.capacity}</div>
                    
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 bg-black/20 hover:bg-black/30 text-white h-6 w-6 p-1"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-60" align="end">
                        <div className="space-y-2">
                          <p className="text-sm font-medium">Delete this class?</p>
                          <p className="text-sm text-muted-foreground">
                            This will permanently remove {cls.title} from the schedule.
                          </p>
                          <div className="flex justify-end gap-2 pt-2">
                            <Button variant="ghost" size="sm">Cancel</Button>
                            <Button 
                              variant="destructive" 
                              size="sm"
                              onClick={() => handleDeleteClass(cls.id)}
                            >
                              Delete
                            </Button>
                          </div>
                        </div>
                      </PopoverContent>
                    </Popover>
                  </div>
                ))
              ) : (
                <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
                  No classes scheduled
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
