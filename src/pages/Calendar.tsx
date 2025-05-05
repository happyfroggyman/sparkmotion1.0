
import { useState, useCallback, memo } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ClassCalendar } from '@/components/calendar/ClassCalendar';
import { Button } from '@/components/ui/button';
import { Plus, Filter } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import GoogleCalendarIntegration from '@/components/calendar/GoogleCalendarIntegration';
import { Switch } from '@/components/ui/switch';

// Memoized ClassCalendar component to prevent unnecessary re-renders
const MemoizedClassCalendar = memo(ClassCalendar);

const Calendar = () => {
  const [addClassDialogOpen, setAddClassDialogOpen] = useState(false);
  const [filterDialogOpen, setFilterDialogOpen] = useState(false);
  const [filterInstructor, setFilterInstructor] = useState('');
  const [showEvents, setShowEvents] = useState(true);
  const [instructors, setInstructors] = useState<string[]>([]);
  const [calendarType, setCalendarType] = useState<'local' | 'google'>('local');
  const [newClass, setNewClass] = useState({
    name: '',
    date: new Date().toISOString().split('T')[0],
    start_time: '09:00',
    end_time: '10:00',
    instructor: '',
    max_students: 10,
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
  
  const handleAddClass = (e: React.FormEvent) => {
    e.preventDefault();
    addClassMutation.mutate();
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
          {calendarType === 'local' && (
            <>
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
            </>
          )}
        </div>
      </div>
      
      {/* Calendar Type Toggle */}
      <Tabs value={calendarType} onValueChange={(value) => setCalendarType(value as 'local' | 'google')} className="mb-4">
        <TabsList>
          <TabsTrigger value="local">Local Calendar</TabsTrigger>
          <TabsTrigger value="google">Google Calendar</TabsTrigger>
        </TabsList>
      </Tabs>
      
      {/* Calendar Content */}
      <div className="rounded-lg border border-border overflow-hidden h-[calc(100vh-15rem)]">
        {calendarType === 'local' ? (
          <MemoizedClassCalendar 
            filterInstructor={filterInstructor}
            onUpdateInstructors={handleUpdateInstructors}
            showEvents={showEvents}
          />
        ) : (
          <GoogleCalendarIntegration />
        )}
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
    </DashboardLayout>
  );
};

export default Calendar;
