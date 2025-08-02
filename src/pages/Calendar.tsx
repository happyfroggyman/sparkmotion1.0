
import { useState, useCallback, memo } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ClassCalendar } from '@/components/calendar/ClassCalendar';
import { Button } from '@/components/ui/button';
import { Plus, Filter, DollarSign, Calendar as CalendarIcon } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';

// Memoized ClassCalendar component to prevent unnecessary re-renders
const MemoizedClassCalendar = memo(ClassCalendar);

const Calendar = () => {
  const [addClassDialogOpen, setAddClassDialogOpen] = useState(false);
  const [addEventDialogOpen, setAddEventDialogOpen] = useState(false);
  const [filterDialogOpen, setFilterDialogOpen] = useState(false);
  const [filterInstructor, setFilterInstructor] = useState('');
  const [showEvents, setShowEvents] = useState(true);
  const [instructors, setInstructors] = useState<string[]>([]);
  const [isRecurring, setIsRecurring] = useState(false);
  
  const [newClass, setNewClass] = useState({
    name: '',
    date: new Date().toISOString().split('T')[0],
    start_time: '09:00',
    end_time: '10:00',
    instructor: '',
    max_students: 10,
  });
  
  const [newEvent, setNewEvent] = useState({
    name: '',
    type: '',
    day_of_week: '',
    date: new Date().toISOString().split('T')[0],
    start_time: '09:00',
    end_time: '10:00',
    location: '',
    max_participants: 10,
    price: 0,
  });
  
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { profile } = useAuth();
  
  const addClassMutation = useMutation({
    mutationFn: async () => {
      if (!profile?.gym_id) {
        throw new Error('Gym ID not found');
      }
      
      const classData = {
        gym_id: profile.gym_id,
        name: newClass.name,
        date: newClass.date,
        start_time: newClass.start_time,
        end_time: newClass.end_time,
        instructor: newClass.instructor,
        max_students: parseInt(String(newClass.max_students)),
        schedule: 'default', // Adding the required schedule field for compatibility
      };
      
      const { data, error } = await supabase
        .from('classes')
        .insert(classData)
        .select()
        .single();
        
      if (error) {
        console.error('Error adding class:', error);
        throw error;
      }
      
      return data;
    },
    onSuccess: () => {
      toast({
        title: "Class Added",
        description: `Class "${newClass.name}" has been added successfully.`,
      });
      setAddClassDialogOpen(false);
      resetNewClassForm();
      queryClient.invalidateQueries({ queryKey: ['classes'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || 'Failed to add class. Please try again.',
        variant: "destructive",
      });
    },
  });

  const addEventMutation = useMutation({
    mutationFn: async () => {
      if (!profile?.gym_id) {
        throw new Error('Gym ID not found');
      }
      
      const eventData = {
        gym_id: profile.gym_id,
        name: newEvent.name,
        type: newEvent.type,
        is_recurring: isRecurring,
        day_of_week: isRecurring ? newEvent.day_of_week : null,
        date: !isRecurring ? newEvent.date : null,
        start_time: newEvent.start_time,
        end_time: newEvent.end_time,
        location: newEvent.location,
        max_participants: parseInt(String(newEvent.max_participants)),
        price: parseFloat(String(newEvent.price)),
      };
      
      const { data, error } = await supabase
        .from('events')
        .insert(eventData)
        .select()
        .single();
        
      if (error) {
        console.error('Error adding event:', error);
        throw error;
      }
      
      return data;
    },
    onSuccess: () => {
      toast({
        title: "Event Added",
        description: `Event "${newEvent.name}" has been added successfully.`,
      });
      setAddEventDialogOpen(false);
      resetNewEventForm();
      queryClient.invalidateQueries({ queryKey: ['events', 'calendar-events'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || 'Failed to add event. Please try again.',
        variant: "destructive",
      });
    },
  });
  
  const resetNewClassForm = () => {
    setNewClass({
      name: '',
      date: new Date().toISOString().split('T')[0],
      start_time: '09:00',
      end_time: '10:00',
      instructor: '',
      max_students: 10,
    });
  };

  const resetNewEventForm = () => {
    setNewEvent({
      name: '',
      type: '',
      day_of_week: '',
      date: new Date().toISOString().split('T')[0],
      start_time: '09:00',
      end_time: '10:00',
      location: '',
      max_participants: 10,
      price: 0,
    });
    setIsRecurring(false);
  };
  
  const handleAddClass = (e: React.FormEvent) => {
    e.preventDefault();
    addClassMutation.mutate();
  };

  const handleAddEvent = () => {
    // Validation
    if (!newEvent.name || !newEvent.type || !newEvent.start_time || !newEvent.end_time || !newEvent.location) {
      toast({
        title: "Error",
        description: "Please fill all required fields.",
        variant: "destructive",
      });
      return;
    }

    if (isRecurring && !newEvent.day_of_week) {
      toast({
        title: "Error",
        description: "Please select day of week for recurring event.",
        variant: "destructive",
      });
      return;
    }

    if (!isRecurring && !newEvent.date) {
      toast({
        title: "Error",
        description: "Please select date for non-recurring event.",
        variant: "destructive",
      });
      return;
    }

    addEventMutation.mutate();
  };
  
  // Memoize the update instructors handler
  const handleUpdateInstructors = useCallback((instructors: string[]) => {
    setInstructors(instructors);
  }, []);

  return (
    <DashboardLayout>
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 mt-2">
        <div>
          <h1 className="text-3xl font-bold">Class Schedule</h1>
          <p className="text-muted-foreground">Manage your classes and bookings</p>
        </div>
        <div className="flex gap-2 mt-4 md:mt-0">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => setFilterDialogOpen(true)}
          >
            <Filter className="h-4 w-4 mr-2" />
            Filter
          </Button>
          <Button 
            size="sm"
            onClick={() => setAddClassDialogOpen(true)}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Class
          </Button>
          <Button 
            variant="secondary"
            size="sm"
            onClick={() => setAddEventDialogOpen(true)}
          >
            <CalendarIcon className="h-4 w-4 mr-2" />
            Add Event
          </Button>
        </div>
      </div>
      
      {/* Calendar Content */}
      <div className="rounded-lg border border-border overflow-hidden h-[calc(100vh-15rem)]">
        <MemoizedClassCalendar 
          filterInstructor={filterInstructor}
          onUpdateInstructors={handleUpdateInstructors}
          showEvents={showEvents}
        />
      </div>
      
      {/* Add Class Dialog */}
      <Dialog open={addClassDialogOpen} onOpenChange={setAddClassDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Class</DialogTitle>
            <DialogDescription>
              Create a new class for your gym's schedule.
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleAddClass}>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Class Name</Label>
                <Input
                  id="name"
                  value={newClass.name}
                  onChange={(e) => setNewClass({ ...newClass, name: e.target.value })}
                  placeholder="e.g., Beginner Gymnastics"
                  required
                />
              </div>
              
              <div className="grid gap-2">
                <Label htmlFor="date">Date</Label>
                <Input
                  id="date"
                  type="date"
                  value={newClass.date}
                  onChange={(e) => setNewClass({ ...newClass, date: e.target.value })}
                  required
                />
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
              
              <div className="grid gap-2">
                <Label htmlFor="instructor">Instructor</Label>
                <Input
                  id="instructor"
                  value={newClass.instructor}
                  onChange={(e) => setNewClass({ ...newClass, instructor: e.target.value })}
                  placeholder="e.g., Coach Emma"
                  required
                />
              </div>
              
              <div className="grid gap-2">
                <Label htmlFor="max_students">Maximum Students</Label>
                <Input
                  id="max_students"
                  type="number"
                  value={newClass.max_students}
                  onChange={(e) => setNewClass({ ...newClass, max_students: parseInt(e.target.value) })}
                  min={1}
                  required
                />
              </div>
            </div>
            
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddClassDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={addClassMutation.isPending}>
                {addClassMutation.isPending ? "Adding..." : "Add Class"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      
      {/* Filter Dialog */}
      <Dialog open={filterDialogOpen} onOpenChange={setFilterDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Filter Classes</DialogTitle>
            <DialogDescription>
              Filter the class schedule by specific criteria.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="filter-instructor">Filter by Instructor</Label>
              <Select
                value={filterInstructor}
                onValueChange={setFilterInstructor}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Instructors" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Instructors</SelectItem>
                  {instructors.map((instructor) => (
                    <SelectItem key={instructor} value={instructor}>
                      {instructor}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="show-events"
                checked={showEvents}
                onCheckedChange={setShowEvents}
              />
              <Label htmlFor="show-events">Show Events</Label>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setFilterDialogOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Event Dialog */}
      <Dialog open={addEventDialogOpen} onOpenChange={setAddEventDialogOpen}>
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle>Add New Event</DialogTitle>
            <DialogDescription>
              Create a new event for your gym.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="event-name" className="text-right">
                Name
              </Label>
              <Input
                id="event-name"
                value={newEvent.name}
                onChange={(e) => setNewEvent({...newEvent, name: e.target.value})}
                className="col-span-3 w-full"
                required
              />
            </div>
            
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="event-type" className="text-right">
                Type
              </Label>
              <Select 
                value={newEvent.type} 
                onValueChange={(value) => setNewEvent({...newEvent, type: value})}
              >
                <SelectTrigger className="col-span-3 w-full">
                  <SelectValue placeholder="Select event type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Open Gym">Open Gym</SelectItem>
                  <SelectItem value="Birthday Party">Birthday Party</SelectItem>
                  <SelectItem value="Special Event">Special Event</SelectItem>
                  <SelectItem value="Camp">Camp</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">Recurring</Label>
              <Checkbox
                checked={isRecurring}
                onCheckedChange={(checked) => setIsRecurring(checked === true)}
              />
            </div>
            
            {isRecurring ? (
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="event-day" className="text-right">
                  Day of Week
                </Label>
                <Select 
                  value={newEvent.day_of_week} 
                  onValueChange={(value) => setNewEvent({...newEvent, day_of_week: value})}
                >
                  <SelectTrigger className="col-span-3 w-full">
                    <SelectValue placeholder="Select day of week" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monday">Monday</SelectItem>
                    <SelectItem value="tuesday">Tuesday</SelectItem>
                    <SelectItem value="wednesday">Wednesday</SelectItem>
                    <SelectItem value="thursday">Thursday</SelectItem>
                    <SelectItem value="friday">Friday</SelectItem>
                    <SelectItem value="saturday">Saturday</SelectItem>
                    <SelectItem value="sunday">Sunday</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="event-date" className="text-right">
                  Date
                </Label>
                <Input
                  id="event-date"
                  type="date"
                  value={newEvent.date}
                  onChange={(e) => setNewEvent({...newEvent, date: e.target.value})}
                  className="col-span-3 w-full"
                  required={!isRecurring}
                />
              </div>
            )}
            
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="event-start-time" className="text-right">
                Start Time
              </Label>
              <Input
                id="event-start-time"
                type="time"
                value={newEvent.start_time}
                onChange={(e) => setNewEvent({...newEvent, start_time: e.target.value})}
                className="col-span-3 w-full"
                required
              />
            </div>
            
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="event-end-time" className="text-right">
                End Time
              </Label>
              <Input
                id="event-end-time"
                type="time"
                value={newEvent.end_time}
                onChange={(e) => setNewEvent({...newEvent, end_time: e.target.value})}
                className="col-span-3 w-full"
                required
              />
            </div>
            
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="event-location" className="text-right">
                Location
              </Label>
              <Input
                id="event-location"
                value={newEvent.location}
                onChange={(e) => setNewEvent({...newEvent, location: e.target.value})}
                className="col-span-3 w-full"
                required
              />
            </div>
            
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="event-capacity" className="text-right">
                Capacity
              </Label>
              <Input
                id="event-capacity"
                type="number"
                value={newEvent.max_participants}
                onChange={(e) => setNewEvent({...newEvent, max_participants: parseInt(e.target.value)})}
                className="col-span-3 w-full"
                min={1}
                required
              />
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="event-price" className="text-right">
                Price ($)
              </Label>
              <div className="relative col-span-3 w-full">
                <div className="absolute left-2.5 top-1/2 transform -translate-y-1/2 text-muted-foreground">
                  <DollarSign className="h-4 w-4" />
                </div>
                <Input
                  id="event-price"
                  type="number"
                  step="0.01"
                  value={newEvent.price}
                  onChange={(e) => setNewEvent({...newEvent, price: parseFloat(e.target.value)})}
                  className="pl-9 w-full"
                  placeholder="0.00"
                  min={0}
                  required
                />
              </div>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddEventDialogOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={handleAddEvent} disabled={addEventMutation.isPending}>
              {addEventMutation.isPending ? 'Adding...' : 'Add Event'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default Calendar;
