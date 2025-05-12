
import { useState, useEffect } from 'react';
import { 
  Dialog, DialogContent, DialogDescription, DialogHeader, 
  DialogTitle, DialogFooter, DialogTrigger 
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Table, TableBody, TableCell, TableHead, 
  TableHeader, TableRow 
} from "@/components/ui/table";
import { 
  Select, SelectContent, SelectItem, 
  SelectTrigger, SelectValue 
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { Card, CardContent } from '../ui/card';
import { DollarSign } from 'lucide-react';
import { formatTimeTo12Hour } from '@/lib/utils';
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from "@/components/ui/alert-dialog";

interface Event {
  id: string;
  name: string;
  type: string;
  date: string | null;
  start_time: string;
  end_time: string;
  location: string;
  is_recurring: boolean;
  day_of_week: string | null;
  price: number;
}

export const EventsTab = () => {
  const [events, setEvents] = useState<Event[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isRecurring, setIsRecurring] = useState(false);
  const [newEvent, setNewEvent] = useState({
    name: '',
    type: 'Open Gym',
    date: '',
    start_time: '08:00',
    end_time: '09:00',
    location: '',
    day_of_week: 'monday',
    max_participants: 10,
    price: 0
  });
  
  // Add state for the delete confirmation dialog
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [eventToDelete, setEventToDelete] = useState<string | null>(null);
  
  const { profile } = useAuth();
  const { toast } = useToast();
  
  useEffect(() => {
    fetchEvents();
  }, [profile?.gym_id]);

  const fetchEvents = async () => {
    if (!profile?.gym_id) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .eq('gym_id', profile.gym_id);
      
      if (error) throw error;
      setEvents(data || []);
    } catch (error: any) {
      console.error('Error fetching events:', error.message);
      toast({
        title: "Error",
        description: "Failed to load events",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddEvent = async () => {
    if (!profile?.gym_id) return;
    
    try {
      const eventData = {
        gym_id: profile.gym_id,
        name: newEvent.name,
        type: newEvent.type,
        date: isRecurring ? null : newEvent.date,
        start_time: newEvent.start_time,
        end_time: newEvent.end_time,
        location: newEvent.location,
        max_participants: parseInt(String(newEvent.max_participants)),
        is_recurring: isRecurring,
        day_of_week: isRecurring ? newEvent.day_of_week : null,
        price: parseFloat(String(newEvent.price)) || 0
      };
      
      const { error } = await supabase
        .from('events')
        .insert(eventData);
      
      if (error) throw error;
      
      toast({
        title: "Success",
        description: "Event created successfully!"
      });
      
      setOpen(false);
      fetchEvents();
      resetForm();
    } catch (error: any) {
      console.error('Error adding event:', error.message);
      toast({
        title: "Error",
        description: error.message || "Failed to create event",
        variant: "destructive"
      });
    }
  };
  
  const resetForm = () => {
    setNewEvent({
      name: '',
      type: 'Open Gym',
      date: '',
      start_time: '08:00',
      end_time: '09:00',
      location: '',
      day_of_week: 'monday',
      max_participants: 10,
      price: 0
    });
    setIsRecurring(false);
  };
  
  const formatDate = (date: string | null) => {
    if (!date) return "Recurring";
    try {
      return format(new Date(date), 'MMM dd, yyyy');
    } catch (e) {
      return date;
    }
  };
  
  // Updated delete event function to handle foreign key constraints
  const handleDeleteEvent = async (id: string) => {
    try {
      // Step 1: Fetch all event instances for this event
      const { data: instances, error: instancesError } = await supabase
        .from('event_instances')
        .select('id')
        .eq('event_id', id);
      
      if (instancesError) throw instancesError;
      
      const instanceIds = instances?.map(instance => instance.id) || [];
      
      // Step 2: Delete all related event registrations if instances exist
      if (instanceIds.length > 0) {
        const { error: registrationsError } = await supabase
          .from('event_registrations')
          .delete()
          .in('event_instance_id', instanceIds);
        
        if (registrationsError) throw registrationsError;
      }
      
      // Step 3: Delete all event instances
      if (instanceIds.length > 0) {
        const { error: deleteInstancesError } = await supabase
          .from('event_instances')
          .delete()
          .in('id', instanceIds);
        
        if (deleteInstancesError) throw deleteInstancesError;
      }
      
      // Step 4: Finally delete the event
      const { error: deleteEventError } = await supabase
        .from('events')
        .delete()
        .eq('id', id);
      
      if (deleteEventError) throw deleteEventError;
      
      toast({
        title: "Success",
        description: "Event deleted successfully"
      });
      
      fetchEvents();
    } catch (error: any) {
      console.error('Error deleting event:', error.message);
      toast({
        title: "Error",
        description: error.message || "Failed to delete event",
        variant: "destructive"
      });
    } finally {
      setEventToDelete(null);
      setDeleteDialogOpen(false);
    }
  };
  
  // Function to open the delete confirmation dialog
  const confirmDeleteEvent = (id: string) => {
    setEventToDelete(id);
    setDeleteDialogOpen(true);
  };

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-semibold">Events</h3>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button>Add Event</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[550px]">
              <DialogHeader>
                <DialogTitle>Add New Event</DialogTitle>
                <DialogDescription>
                  Create a new event for your gym.
                </DialogDescription>
              </DialogHeader>
              
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="name" className="text-right">
                    Name
                  </Label>
                  <Input
                    id="name"
                    value={newEvent.name}
                    onChange={(e) => setNewEvent({...newEvent, name: e.target.value})}
                    className="col-span-3 w-full"
                    required
                  />
                </div>
                
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="type" className="text-right">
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
                    <Label htmlFor="day_of_week" className="text-right">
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
                    <Label htmlFor="date" className="text-right">
                      Date
                    </Label>
                    <Input
                      id="date"
                      type="date"
                      value={newEvent.date}
                      onChange={(e) => setNewEvent({...newEvent, date: e.target.value})}
                      className="col-span-3 w-full"
                      required={!isRecurring}
                    />
                  </div>
                )}
                
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="start_time" className="text-right">
                    Start Time
                  </Label>
                  <Input
                    id="start_time"
                    type="time"
                    value={newEvent.start_time}
                    onChange={(e) => setNewEvent({...newEvent, start_time: e.target.value})}
                    className="col-span-3 w-full"
                    required
                  />
                </div>
                
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="end_time" className="text-right">
                    End Time
                  </Label>
                  <Input
                    id="end_time"
                    type="time"
                    value={newEvent.end_time}
                    onChange={(e) => setNewEvent({...newEvent, end_time: e.target.value})}
                    className="col-span-3 w-full"
                    required
                  />
                </div>
                
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="location" className="text-right">
                    Location
                  </Label>
                  <Input
                    id="location"
                    value={newEvent.location}
                    onChange={(e) => setNewEvent({...newEvent, location: e.target.value})}
                    className="col-span-3 w-full"
                    required
                  />
                </div>
                
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="max_participants" className="text-right">
                    Capacity
                  </Label>
                  <Input
                    id="max_participants"
                    type="number"
                    value={newEvent.max_participants}
                    onChange={(e) => setNewEvent({...newEvent, max_participants: parseInt(e.target.value)})}
                    className="col-span-3 w-full"
                    min={1}
                    required
                  />
                </div>

                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="price" className="text-right">
                    Price ($)
                  </Label>
                  <div className="relative col-span-3 w-full">
                    <div className="absolute left-2.5 top-1/2 transform -translate-y-1/2 text-muted-foreground">
                      <DollarSign className="h-4 w-4" />
                    </div>
                    <Input
                      id="price"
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
                <Button variant="outline" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button type="button" onClick={handleAddEvent}>
                  Add Event
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
        
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
          </div>
        ) : events.length === 0 ? (
          <div className="text-center py-10">
            <p className="text-muted-foreground">No events found. Create your first event!</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Date/Schedule</TableHead>
                <TableHead>Time</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {events.map((event) => (
                <TableRow key={event.id}>
                  <TableCell className="font-medium">{event.name}</TableCell>
                  <TableCell>{event.type}</TableCell>
                  <TableCell>
                    {event.is_recurring 
                      ? `Every ${event.day_of_week?.charAt(0).toUpperCase()}${event.day_of_week?.slice(1)}` 
                      : formatDate(event.date)
                    }
                  </TableCell>
                  <TableCell>{`${formatTimeTo12Hour(event.start_time)} - ${formatTimeTo12Hour(event.end_time)}`}</TableCell>
                  <TableCell>{event.location}</TableCell>
                  <TableCell>${event.price?.toFixed(2) || '0.00'}</TableCell>
                  <TableCell>
                    <Button 
                      variant="destructive" 
                      size="sm"
                      onClick={() => confirmDeleteEvent(event.id)}
                    >
                      Delete
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
      
      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action will permanently delete this event and all associated registrations. 
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => eventToDelete && handleDeleteEvent(eventToDelete)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
};

export default EventsTab;
