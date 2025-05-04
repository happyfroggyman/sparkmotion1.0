import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Search, Trash2, PartyPopper, Gift, Calendar } from 'lucide-react';
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from "@/components/ui/checkbox";

// Define the Event type
type Event = {
  id: string;
  gym_id: string;
  name: string;
  type: string;
  date: string | null;
  start_time: string;
  end_time: string;
  description: string;
  max_participants: number;
  location: string;
  created_at?: string;
  is_recurring: boolean;
  day_of_week?: string | null;
};

// Event types options
const EVENT_TYPES = [
  { value: 'birthday_party', label: 'Birthday Party' },
  { value: 'open_gym', label: 'Open Gym' },
  { value: 'special_event', label: 'Special Event' },
  { value: 'camp', label: 'Camp' },
  { value: 'competition', label: 'Competition' },
  { value: 'other', label: 'Other' }
];

// Day of week options for recurring events
const DAYS_OF_WEEK = [
  { value: 'Monday', label: 'Monday' },
  { value: 'Tuesday', label: 'Tuesday' },
  { value: 'Wednesday', label: 'Wednesday' },
  { value: 'Thursday', label: 'Thursday' },
  { value: 'Friday', label: 'Friday' },
  { value: 'Saturday', label: 'Saturday' },
  { value: 'Sunday', label: 'Sunday' }
];

// Helper function to convert 24-hour time to 12-hour format
const formatTo12Hour = (timeString: string): string => {
  if (!timeString) return '';
  
  // Extract hours and minutes
  const [hours, minutes] = timeString.split(':').map(num => parseInt(num, 10));
  
  if (isNaN(hours) || isNaN(minutes)) return timeString;
  
  // Determine AM/PM
  const period = hours >= 12 ? 'PM' : 'AM';
  
  // Convert to 12-hour format
  const displayHours = hours % 12 || 12;
  
  // Format the time string with leading zeros for minutes
  return `${displayHours}:${minutes.toString().padStart(2, '0')} ${period}`;
};

export function EventsTab() {
  const [addEventDialogOpen, setAddEventDialogOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [eventForm, setEventForm] = useState<Partial<Event>>({
    name: '',
    type: 'open_gym',
    date: format(new Date(), 'yyyy-MM-dd'),
    start_time: '09:00',
    end_time: '11:00',
    description: '',
    max_participants: 20,
    location: 'Main Gym',
    is_recurring: false,
    day_of_week: 'Monday'
  });
  
  // Search state
  const [searchTerm, setSearchTerm] = useState('');
  const [eventToDelete, setEventToDelete] = useState<string | null>(null);
  
  const { profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Query for events
  const { data: events, isLoading: eventsLoading } = useQuery({
    queryKey: ['events', profile?.gym_id],
    queryFn: async () => {
      if (!profile?.gym_id) {
        throw new Error('Gym ID not found');
      }

      console.log('Fetching events for gym_id:', profile.gym_id);
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .eq('gym_id', profile.gym_id)
        .order('date', { ascending: true, nullsFirst: false });

      if (error) {
        console.error('Error fetching events:', error);
        throw error;
      }

      console.log('Fetched events:', data);
      return data as Event[];
    },
    enabled: !!profile?.gym_id,
  });

  // Filter events based on search term
  const filteredEvents = React.useMemo(() => {
    if (eventsLoading || !events) {
      return [];
    }

    if (!searchTerm.trim()) {
      return events;
    }

    const searchTermLower = searchTerm.toLowerCase();
    
    return events.filter(event => 
      event.name.toLowerCase().includes(searchTermLower) ||
      event.type.toLowerCase().includes(searchTermLower) ||
      event.description?.toLowerCase().includes(searchTermLower) ||
      event.location?.toLowerCase().includes(searchTermLower) ||
      (event.date && event.date.includes(searchTermLower))
    );
  }, [events, searchTerm, eventsLoading]);

  // Add event mutation
  const addEventMutation = useMutation({
    mutationFn: async (eventData: Omit<Event, 'id' | 'created_at'>) => {
      console.log('Adding event with data:', eventData);
      const { data, error } = await supabase
        .from('events')
        .insert(eventData)
        .select();

      if (error) {
        console.error('Error adding event:', error);
        throw error;
      }

      return data[0] as Event;
    },
    onSuccess: () => {
      toast({
        title: "Event Added",
        description: `Event "${eventForm.name}" has been added successfully.`,
      });
      setAddEventDialogOpen(false);
      resetForm();
      queryClient.invalidateQueries({ queryKey: ['events'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || 'Failed to add event. Please try again.',
        variant: "destructive",
      });
    },
  });

  // Update event mutation
  const updateEventMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Event> }) => {
      console.log('Updating event with id:', id, 'and data:', data);
      const { error } = await supabase
        .from('events')
        .update(data)
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Event Updated",
        description: `Event "${eventForm.name}" has been updated successfully.`,
      });
      setAddEventDialogOpen(false);
      resetForm();
      queryClient.invalidateQueries({ queryKey: ['events'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || 'Failed to update event. Please try again.',
        variant: "destructive",
      });
    },
  });

  // Delete event mutation
  const deleteEventMutation = useMutation({
    mutationFn: async (eventId: string) => {
      const { error } = await supabase
        .from('events')
        .delete()
        .eq('id', eventId);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Event Deleted",
        description: "Event has been deleted successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['events'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || 'Failed to delete event. Please try again.',
        variant: "destructive",
      });
    },
  });

  const handleEditEvent = (event: Event) => {
    setIsEditing(true);
    setEventForm({
      ...event,
      max_participants: event.max_participants || 20,
      is_recurring: !!event.is_recurring
    });
    setAddEventDialogOpen(true);
  };

  const resetForm = () => {
    setIsEditing(false);
    setEventForm({
      name: '',
      type: 'open_gym',
      date: format(new Date(), 'yyyy-MM-dd'),
      start_time: '09:00',
      end_time: '11:00',
      description: '',
      max_participants: 20,
      location: 'Main Gym',
      is_recurring: false,
      day_of_week: 'Monday'
    });
  };

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!profile?.gym_id) {
      toast({
        title: "Error",
        description: "Gym ID not found. Please reload the page and try again.",
        variant: "destructive",
      });
      return;
    }
    
    // Prepare event data based on whether it's recurring or not
    const eventData = {
      ...eventForm,
      gym_id: profile.gym_id,
      max_participants: Number(eventForm.max_participants),
      // For recurring events, set date to null and ensure day_of_week is set
      // For non-recurring events, set day_of_week to null and ensure date is set
      date: eventForm.is_recurring ? null : eventForm.date,
      day_of_week: eventForm.is_recurring ? eventForm.day_of_week : null
    } as Omit<Event, 'id' | 'created_at'>;
    
    console.log('Prepared event data for submission:', eventData);
    
    if (isEditing && eventForm.id) {
      updateEventMutation.mutate({ id: eventForm.id, data: eventData });
    } else {
      addEventMutation.mutate(eventData);
    }
  };

  const handleDeleteClick = (eventId: string) => {
    setEventToDelete(eventId);
  };

  const handleConfirmDelete = () => {
    if (eventToDelete) {
      deleteEventMutation.mutate(eventToDelete);
      setEventToDelete(null);
    }
  };
  
  // Get event type icon
  const getEventTypeIcon = (type: string) => {
    switch(type) {
      case 'birthday_party':
        return <Gift className="h-4 w-4" />;
      case 'open_gym':
        return <Calendar className="h-4 w-4" />;
      default:
        return <PartyPopper className="h-4 w-4" />;
    }
  };
  
  // Get event type display name
  const getEventTypeDisplay = (type: string) => {
    const eventType = EVENT_TYPES.find(t => t.value === type);
    return eventType ? eventType.label : type;
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="pt-6">
          <Button onClick={() => setAddEventDialogOpen(true)}>
            Add Event
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <h3 className="text-lg font-medium">Scheduled Events</h3>
            
            {/* Search input */}
            <div className="relative w-full sm:w-64">
              <Input
                placeholder="Search events..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pr-8"
              />
              <Search className="h-4 w-4 absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
            </div>
          </div>
          
          <ScrollArea className="h-[400px]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Event Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {eventsLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      <div className="flex justify-center items-center">
                        <Loader2 className="h-6 w-6 text-primary animate-spin mr-2" />
                        <span>Loading events...</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : filteredEvents && filteredEvents.length > 0 ? (
                  filteredEvents.map(event => (
                    <TableRow key={event.id} className="cursor-pointer hover:bg-muted/50">
                      <TableCell className="font-medium">{event.name}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          {getEventTypeIcon(event.type)}
                          <span>{getEventTypeDisplay(event.type)}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {event.is_recurring ? (
                          <div className="flex items-center">
                            <span>Every {event.day_of_week}</span>
                          </div>
                        ) : (
                          event.date && format(new Date(event.date), 'MMM d, yyyy')
                        )}
                      </TableCell>
                      <TableCell>
                        {`${formatTo12Hour(event.start_time)} - ${formatTo12Hour(event.end_time)}`}
                      </TableCell>
                      <TableCell>{event.location}</TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => handleEditEvent(event)}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleDeleteClick(event.id)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      {searchTerm ? (
                        <div className="text-muted-foreground">
                          No events found matching "{searchTerm}". Try a different search term.
                        </div>
                      ) : (
                        <div className="text-muted-foreground">
                          No events scheduled yet. Click "Add Event" to create your first gym event.
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>

      <Dialog open={addEventDialogOpen} onOpenChange={setAddEventDialogOpen}>
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle>{isEditing ? 'Edit Event' : 'Add New Event'}</DialogTitle>
            <DialogDescription>
              {isEditing ? 'Update the event details below.' : 'Schedule a new event for your gym.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 max-h-[70vh] overflow-y-auto">
            <div className="space-y-2">
              <Label htmlFor="name">Event Name</Label>
              <Input
                id="name"
                value={eventForm.name}
                onChange={(e) => setEventForm({ ...eventForm, name: e.target.value })}
                placeholder="e.g., Summer Open Gym"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="type">Event Type</Label>
              <Select 
                value={eventForm.type} 
                onValueChange={(value) => setEventForm({ ...eventForm, type: value })}
              >
                <SelectTrigger id="type">
                  <SelectValue placeholder="Select event type" />
                </SelectTrigger>
                <SelectContent>
                  {EVENT_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      <div className="flex items-center">
                        {type.value === 'birthday_party' && <Gift className="h-4 w-4 mr-2" />}
                        {type.value === 'open_gym' && <Calendar className="h-4 w-4 mr-2" />}
                        {!['birthday_party', 'open_gym'].includes(type.value) && <PartyPopper className="h-4 w-4 mr-2" />}
                        {type.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex items-center space-x-2 py-2">
              <Checkbox 
                id="is_recurring" 
                checked={eventForm.is_recurring}
                onCheckedChange={(checked) => 
                  setEventForm({ ...eventForm, is_recurring: checked as boolean })
                }
              />
              <Label htmlFor="is_recurring" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                Recurring Event
              </Label>
            </div>
            
            {eventForm.is_recurring ? (
              <div className="space-y-2">
                <Label htmlFor="day_of_week">Day of Week</Label>
                <Select 
                  value={eventForm.day_of_week || 'Monday'} 
                  onValueChange={(value) => setEventForm({ ...eventForm, day_of_week: value })}
                >
                  <SelectTrigger id="day_of_week">
                    <SelectValue placeholder="Select day of week" />
                  </SelectTrigger>
                  <SelectContent>
                    {DAYS_OF_WEEK.map((day) => (
                      <SelectItem key={day.value} value={day.value}>
                        {day.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="date">Date</Label>
                <Input
                  id="date"
                  type="date"
                  value={eventForm.date || ''}
                  onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })}
                />
              </div>
            )}
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {!eventForm.is_recurring && (
                <div className="space-y-2">
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    value={eventForm.location}
                    onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })}
                    placeholder="Main Gym"
                  />
                </div>
              )}
              
              {eventForm.is_recurring && (
                <div className="md:col-span-2 space-y-2">
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    value={eventForm.location}
                    onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })}
                    placeholder="Main Gym"
                  />
                </div>
              )}
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="start_time">Start Time</Label>
                <Input
                  id="start_time"
                  type="time"
                  value={eventForm.start_time}
                  onChange={(e) => setEventForm({ ...eventForm, start_time: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="end_time">End Time</Label>
                <Input
                  id="end_time"
                  type="time"
                  value={eventForm.end_time}
                  onChange={(e) => setEventForm({ ...eventForm, end_time: e.target.value })}
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="max_participants">Maximum Participants</Label>
              <Input
                id="max_participants"
                type="number"
                value={eventForm.max_participants}
                onChange={(e) => setEventForm({ ...eventForm, max_participants: parseInt(e.target.value) })}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={eventForm.description}
                onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                placeholder="Describe the event details, requirements, etc."
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setAddEventDialogOpen(false);
              resetForm();
            }}>
              Cancel
            </Button>
            <Button onClick={handleAddEvent}>
              {isEditing ? 'Update Event' : 'Add Event'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!eventToDelete} onOpenChange={() => setEventToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Event</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this event? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="outline" onClick={() => setEventToDelete(null)}>
              No, keep it
            </Button>
            <Button variant="destructive" onClick={handleConfirmDelete}>
              Yes, delete it
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
