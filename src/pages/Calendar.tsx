
import { useState, useCallback, memo, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ClassCalendar } from '@/components/calendar/ClassCalendar';
import CalendarColorSettings from '@/components/calendar/CalendarColorSettings';
import { Button } from '@/components/ui/button';
import { Plus, Filter, DollarSign, Calendar as CalendarIcon, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { format } from 'date-fns';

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
  
  const [classForm, setClassForm] = useState({
    gym_id: '',
    name: '',
    date: format(new Date(), 'yyyy-MM-dd'),
    start_time: '09:00',
    end_time: '10:00',
    instructor: '',
    max_students: '10',
    class_type_id: '',
    is_recurring: false,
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

  // Query for class types
  const { data: classTypes, isLoading: classTypesLoading } = useQuery({
    queryKey: ['class-types', profile?.gym_id],
    queryFn: async () => {
      if (!profile?.gym_id) {
        throw new Error('Gym ID not found');
      }

      const { data, error } = await supabase
        .from('class_types')
        .select('*')
        .eq('gym_id', profile.gym_id);

      if (error) {
        console.error('Error fetching class types:', error);
        throw error;
      }

      return data;
    },
    enabled: !!profile?.gym_id,
  });

  // Query for staff users
  const { data: staffUsers, isLoading: staffLoading } = useQuery({
    queryKey: ['staff-users', profile?.gym_id],
    queryFn: async () => {
      if (!profile?.gym_id) {
        throw new Error('Gym ID not found');
      }

      const { data, error } = await supabase
        .from('users')
        .select('id, first_name, last_name')
        .eq('gym_id', profile.gym_id)
        .eq('role', 'staff')
        .order('last_name');

      if (error) {
        console.error('Error fetching staff users:', error);
        throw error;
      }

      return (data || []).map(user => ({
        ...user,
        fullName: `${user.first_name} ${user.last_name}`
      }));
    },
    enabled: !!profile?.gym_id,
  });

  // Query for calendar color settings
  const { data: colorSettings } = useQuery({
    queryKey: ['calendar-settings', profile?.gym_id],
    queryFn: async () => {
      if (!profile?.gym_id) return {};
      
      const { data, error } = await supabase
        .from('calendar_settings')
        .select('*')
        .eq('gym_id', profile.gym_id);
      
      if (error) {
        console.error('Error fetching calendar settings:', error);
        return {};
      }
      
      // Convert to color map for easy lookup
      const colorMap: { [key: string]: string } = {};
      data.forEach(setting => {
        const key = setting.type_id || 'events';
        colorMap[key] = setting.color;
      });
      
      return colorMap;
    },
    enabled: !!profile?.gym_id,
  });

  // Update gym_id when profile changes
  useEffect(() => {
    if (profile?.gym_id) {
      setClassForm(prev => ({ ...prev, gym_id: profile.gym_id }));
    }
  }, [profile]);

  // Set default class type when available
  useEffect(() => {
    if (classTypes && classTypes.length > 0 && !classForm.class_type_id) {
      setClassForm(prev => ({ ...prev, class_type_id: classTypes[0].id }));
    }
  }, [classTypes, classForm.class_type_id]);
  
  const addClassMutation = useMutation({
    mutationFn: async () => {
      if (!profile?.gym_id) {
        throw new Error('Gym ID not found');
      }
      
      let dayOfWeek = null;
      if (classForm.is_recurring) {
        const date = new Date(classForm.date);
        const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        dayOfWeek = days[date.getDay()];
      }

      const classData = {
        gym_id: profile.gym_id,
        name: classForm.name,
        date: classForm.date,
        start_time: classForm.start_time,
        end_time: classForm.end_time,
        instructor: classForm.instructor,
        max_students: parseInt(String(classForm.max_students)),
        class_type_id: classForm.class_type_id,
        is_recurring: classForm.is_recurring,
        day_of_week: dayOfWeek,
      };
      
      const { data, error } = await supabase
        .from('classes')
        .insert(classData as any)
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
        description: `Class "${classForm.name}" has been added successfully.`,
      });
      setAddClassDialogOpen(false);
      resetClassForm();
      queryClient.invalidateQueries({ queryKey: ['classes'] });
      queryClient.invalidateQueries({ queryKey: ['calendar-classes'] });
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
  
  const resetClassForm = () => {
    setClassForm({
      gym_id: profile?.gym_id || '',
      name: '',
      date: format(new Date(), 'yyyy-MM-dd'),
      start_time: '09:00',
      end_time: '10:00',
      instructor: '',
      max_students: '10',
      class_type_id: classTypes && classTypes.length > 0 ? classTypes[0].id : '',
      is_recurring: false,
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
  
  const handleAddClass = () => {
    // Validation
    if (!classForm.name || !classForm.class_type_id || !classForm.date || !classForm.start_time || !classForm.end_time || !classForm.instructor) {
      toast({
        title: "Error",
        description: "Please fill all required fields.",
        variant: "destructive",
      });
      return;
    }
    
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
          colorSettings={colorSettings || {}}
        />
      </div>
      
      {/* Add Class Dialog */}
      <Dialog open={addClassDialogOpen} onOpenChange={setAddClassDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Class</DialogTitle>
            <DialogDescription>
              Schedule a new class for your gym.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="class_type_id">Class Type</Label>
              {classTypesLoading ? (
                <div>Loading class types...</div>
              ) : classTypes && classTypes.length > 0 ? (
                <Select 
                  value={classForm.class_type_id} 
                  onValueChange={(value) => setClassForm({ ...classForm, class_type_id: value })}
                >
                  <SelectTrigger id="class_type_id">
                    <SelectValue placeholder="Select a class type" />
                  </SelectTrigger>
                  <SelectContent>
                    {classTypes.map((type) => (
                      <SelectItem key={type.id} value={type.id}>{type.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <div className="text-amber-500">
                  No class types available. Please create a class type first.
                </div>
              )}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="name">Class Name</Label>
              <Input
                id="name"
                value={classForm.name}
                onChange={(e) => setClassForm({ ...classForm, name: e.target.value })}
                placeholder="e.g., Beginner Gymnastics"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                type="date"
                value={classForm.date}
                onChange={(e) => setClassForm({ ...classForm, date: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="start_time">Start Time</Label>
              <Input
                id="start_time"
                type="time"
                value={classForm.start_time}
                onChange={(e) => setClassForm({ ...classForm, start_time: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end_time">End Time</Label>
              <Input
                id="end_time"
                type="time"
                value={classForm.end_time}
                onChange={(e) => setClassForm({ ...classForm, end_time: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="instructor">Instructor</Label>
              {staffLoading ? (
                <div className="flex items-center space-x-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm">Loading instructors...</span>
                </div>
              ) : staffUsers && staffUsers.length > 0 ? (
                <Select 
                  value={classForm.instructor} 
                  onValueChange={(value) => setClassForm({ ...classForm, instructor: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select an instructor" />
                  </SelectTrigger>
                  <SelectContent>
                    {staffUsers.map((staff) => (
                      <SelectItem 
                        key={staff.id} 
                        value={staff.id}
                      >
                        {staff.fullName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <div className="text-sm text-amber-500">
                  No staff users available. Please add staff members first.
                </div>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="max_students">Max Students</Label>
              <Input
                id="max_students"
                type="number"
                value={classForm.max_students}
                onChange={(e) => setClassForm({ ...classForm, max_students: e.target.value })}
              />
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="is_recurring"
                checked={classForm.is_recurring}
                onCheckedChange={(checked) => 
                  setClassForm({ ...classForm, is_recurring: checked as boolean })
                }
              />
              <Label htmlFor="is_recurring">Recurring weekly class</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setAddClassDialogOpen(false);
              resetClassForm();
            }}>
              Cancel
            </Button>
            <Button onClick={handleAddClass}>
              Add Class
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Filter Dialog */}
      <Dialog open={filterDialogOpen} onOpenChange={setFilterDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Calendar Settings</DialogTitle>
            <DialogDescription>
              Customize calendar appearance and filter options.
            </DialogDescription>
          </DialogHeader>
          
          <Tabs defaultValue="colors" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="colors">Colors</TabsTrigger>
              <TabsTrigger value="filters">Filters</TabsTrigger>
            </TabsList>
            
            <TabsContent value="colors" className="space-y-4">
              <CalendarColorSettings />
            </TabsContent>
            
            <TabsContent value="filters" className="space-y-4">
              <div className="grid gap-4">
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
            </TabsContent>
          </Tabs>
          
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
