
import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { format, differenceInMinutes, parseISO, startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from 'date-fns';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle, 
  CardDescription,
  CardFooter
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Clock, 
  LogIn, 
  LogOut, 
  Calendar, 
  AlertTriangle, 
  MapPin,
  ClipboardList
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

interface TimeClockEntry {
  id: string;
  staff_id: string;
  clock_in: string;
  clock_out: string | null;
  date: string;
  status: 'active' | 'completed' | 'modified';
  notes?: string;
  location_in?: { lat: number; lng: number };
  location_out?: { lat: number; lng: number };
}

export function StaffTimeClock() {
  const [activeTab, setActiveTab] = useState('today');
  const [clockInDialogOpen, setClockInDialogOpen] = useState(false);
  const [clockOutDialogOpen, setClockOutDialogOpen] = useState(false);
  const [locationEnabled, setLocationEnabled] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [notes, setNotes] = useState('');
  
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Check if geolocation is available
  useEffect(() => {
    if ("geolocation" in navigator) {
      setLocationEnabled(true);
    } else {
      setLocationEnabled(false);
    }
  }, []);
  
  // Fetch current user's active time clock entry
  const { data: activeEntry, isLoading: activeEntryLoading } = useQuery({
    queryKey: ['time-clock-active', user?.id],
    queryFn: async () => {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }

      const { data, error } = await supabase
        .from('time_clock_entries')
        .select('*')
        .eq('staff_id', user.id)
        .eq('status', 'active')
        .maybeSingle();

      if (error) {
        console.error('Error fetching active time clock entry:', error);
        throw error;
      }

      return data;
    },
    enabled: !!user?.id
  });
  
  // Fetch time clock history based on the active tab
  const { data: timeClockHistory, isLoading: historyLoading } = useQuery({
    queryKey: ['time-clock-history', user?.id, activeTab],
    queryFn: async () => {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }

      const now = new Date();
      let startDate: Date;
      let endDate: Date;

      switch (activeTab) {
        case 'today':
          startDate = startOfDay(now);
          endDate = endOfDay(now);
          break;
        case 'week':
          startDate = startOfWeek(now, { weekStartsOn: 1 });
          endDate = endOfWeek(now, { weekStartsOn: 1 });
          break;
        case 'month':
          startDate = startOfMonth(now);
          endDate = endOfMonth(now);
          break;
        default:
          startDate = startOfDay(now);
          endDate = endOfDay(now);
      }

      console.log(`Fetching time clock history from ${format(startDate, 'yyyy-MM-dd')} to ${format(endDate, 'yyyy-MM-dd')}`);

      // Query completed entries for the selected date range
      const { data, error } = await supabase
        .from('time_clock_entries')
        .select('*')
        .eq('staff_id', user.id)
        .gte('date', format(startDate, 'yyyy-MM-dd'))
        .lte('date', format(endDate, 'yyyy-MM-dd'))
        .order('clock_in', { ascending: false });

      if (error) {
        console.error('Error fetching time clock history:', error);
        throw error;
      }

      console.log(`Found ${data?.length || 0} time clock entries`);
      return data || [];
    },
    enabled: !!user?.id
  });
  
  // Handle clock in
  const handleClockIn = async () => {
    if (locationEnabled) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCurrentLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
          setClockInDialogOpen(true);
        },
        (error) => {
          console.error("Error getting location:", error);
          toast({
            title: "Location Error",
            description: "Could not access your location. Please enable location services.",
            variant: "destructive",
          });
        }
      );
    } else {
      setClockInDialogOpen(true);
    }
  };
  
  // Handle clock out
  const handleClockOut = async () => {
    if (locationEnabled) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCurrentLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
          setClockOutDialogOpen(true);
        },
        (error) => {
          console.error("Error getting location:", error);
          toast({
            title: "Location Error",
            description: "Could not access your location. Please enable location services.",
            variant: "destructive",
          });
        }
      );
    } else {
      setClockOutDialogOpen(true);
    }
  };
  
  // Mutation for clocking in
  const clockInMutation = useMutation({
    mutationFn: async () => {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }

      const now = new Date();
      const entry = {
        staff_id: user.id,
        clock_in: now.toISOString(),
        clock_out: null,
        date: format(now, 'yyyy-MM-dd'),
        status: 'active',
        notes: notes || null,
        location_in: currentLocation || null,
      };

      console.log('Creating new time clock entry:', entry);
      
      const { data, error } = await supabase
        .from('time_clock_entries')
        .insert(entry)
        .select()
        .single();

      if (error) {
        console.error('Error clocking in:', error);
        throw error;
      }

      console.log('Time clock entry created:', data);
      return data;
    },
    onSuccess: () => {
      toast({
        title: "Clocked In",
        description: `You have clocked in at ${format(new Date(), 'h:mm a')}`,
      });
      setClockInDialogOpen(false);
      setNotes('');
      queryClient.invalidateQueries({ queryKey: ['time-clock-active'] });
      queryClient.invalidateQueries({ queryKey: ['time-clock-history'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || 'Failed to clock in. Please try again.',
        variant: "destructive",
      });
    },
  });

  // Mutation for clocking out
  const clockOutMutation = useMutation({
    mutationFn: async () => {
      if (!user?.id || !activeEntry) {
        throw new Error('No active time clock entry found');
      }

      const now = new Date();
      const updatedEntry = {
        clock_out: now.toISOString(),
        status: 'completed',
        notes: notes || activeEntry.notes,
        location_out: currentLocation || null,
      };

      console.log('Updating time clock entry:', activeEntry.id, updatedEntry);

      const { data, error } = await supabase
        .from('time_clock_entries')
        .update(updatedEntry)
        .eq('id', activeEntry.id)
        .select()
        .single();

      if (error) {
        console.error('Error clocking out:', error);
        throw error;
      }

      console.log('Time clock entry updated:', data);
      return data;
    },
    onSuccess: () => {
      toast({
        title: "Clocked Out",
        description: `You have clocked out at ${format(new Date(), 'h:mm a')}`,
      });
      setClockOutDialogOpen(false);
      setNotes('');
      queryClient.invalidateQueries({ queryKey: ['time-clock-active'] });
      queryClient.invalidateQueries({ queryKey: ['time-clock-history'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || 'Failed to clock out. Please try again.',
        variant: "destructive",
      });
    },
  });
  
  // Submit clock in
  const submitClockIn = async () => {
    clockInMutation.mutate();
  };
  
  // Submit clock out
  const submitClockOut = async () => {
    clockOutMutation.mutate();
  };
  
  // Format time duration
  const formatDuration = (entry: TimeClockEntry) => {
    if (!entry.clock_out) {
      const now = new Date();
      const clockIn = parseISO(entry.clock_in);
      const minutes = differenceInMinutes(now, clockIn);
      const hours = Math.floor(minutes / 60);
      const mins = minutes % 60;
      return `${hours}h ${mins}m (In progress)`;
    } else {
      const clockIn = parseISO(entry.clock_in);
      const clockOut = parseISO(entry.clock_out);
      const minutes = differenceInMinutes(clockOut, clockIn);
      const hours = Math.floor(minutes / 60);
      const mins = minutes % 60;
      return `${hours}h ${mins}m`;
    }
  };
  
  // Calculate total hours
  const calculateTotalHours = (entries: TimeClockEntry[]) => {
    const totalMinutes = entries.reduce((total, entry) => {
      if (entry.clock_out) {
        const clockIn = parseISO(entry.clock_in);
        const clockOut = parseISO(entry.clock_out);
        return total + differenceInMinutes(clockOut, clockIn);
      }
      return total;
    }, 0);
    
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${hours}h ${minutes}m`;
  };
  
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Current Status Card */}
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary" />
              Time Clock Status
            </CardTitle>
            <CardDescription>
              {format(new Date(), 'EEEE, MMMM d, yyyy')}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center py-6">
            <div className="text-4xl font-bold mb-2">
              {format(new Date(), 'h:mm a')}
            </div>
            <Badge 
              variant="outline" 
              className={`${
                activeEntry 
                  ? 'bg-green-100 text-green-700 hover:bg-green-100' 
                  : 'bg-amber-100 text-amber-700 hover:bg-amber-100'
              }`}
            >
              {activeEntry ? 'Currently Clocked In' : 'Not Clocked In'}
            </Badge>
            
            {activeEntry && (
              <div className="mt-4 text-center">
                <p className="text-sm text-muted-foreground mb-1">
                  Clocked in at {format(parseISO(activeEntry.clock_in), 'h:mm a')}
                </p>
                <p className="text-sm font-medium">
                  Duration: {formatDuration(activeEntry)}
                </p>
              </div>
            )}
            
            <div className="mt-6 flex gap-4">
              <Button 
                className="gap-2" 
                disabled={!!activeEntry || clockInMutation.isPending} 
                onClick={handleClockIn}
              >
                {clockInMutation.isPending ? (
                  <>Processing...</>
                ) : (
                  <>
                    <LogIn className="h-4 w-4" />
                    Clock In
                  </>
                )}
              </Button>
              <Button 
                className="gap-2" 
                variant="outline" 
                disabled={!activeEntry || clockOutMutation.isPending} 
                onClick={handleClockOut}
              >
                {clockOutMutation.isPending ? (
                  <>Processing...</>
                ) : (
                  <>
                    <LogOut className="h-4 w-4" />
                    Clock Out
                  </>
                )}
              </Button>
            </div>
            
            {locationEnabled && (
              <div className="mt-4 flex items-center text-sm text-muted-foreground">
                <MapPin className="h-3 w-3 mr-1" />
                <span>Location tracking enabled</span>
              </div>
            )}
          </CardContent>
        </Card>
        
        {/* Time Clock History Card */}
        <Card className="md:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between mb-2">
              <CardTitle className="flex items-center gap-2">
                <ClipboardList className="h-5 w-5 text-primary" />
                Time Clock History
              </CardTitle>
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList>
                  <TabsTrigger value="today">Today</TabsTrigger>
                  <TabsTrigger value="week">This Week</TabsTrigger>
                  <TabsTrigger value="month">This Month</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
            <CardDescription>
              View your recent time clock entries
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[250px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Clock In</TableHead>
                    <TableHead>Clock Out</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {historyLoading ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-4">Loading entries...</TableCell>
                    </TableRow>
                  ) : timeClockHistory && timeClockHistory.length > 0 ? (
                    <>
                      {activeEntry && (
                        <TableRow>
                          <TableCell>{format(parseISO(activeEntry.date), 'MMM d')}</TableCell>
                          <TableCell>{format(parseISO(activeEntry.clock_in), 'h:mm a')}</TableCell>
                          <TableCell>-</TableCell>
                          <TableCell>{formatDuration(activeEntry)}</TableCell>
                          <TableCell>
                            <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100">
                              Active
                            </Badge>
                          </TableCell>
                        </TableRow>
                      )}
                      
                      {timeClockHistory.map(entry => (
                        // Don't show active entry twice
                        activeEntry?.id !== entry.id && (
                          <TableRow key={entry.id}>
                            <TableCell>{format(parseISO(entry.date), 'MMM d')}</TableCell>
                            <TableCell>{format(parseISO(entry.clock_in), 'h:mm a')}</TableCell>
                            <TableCell>
                              {entry.clock_out ? format(parseISO(entry.clock_out), 'h:mm a') : '-'}
                            </TableCell>
                            <TableCell>{formatDuration(entry)}</TableCell>
                            <TableCell>
                              <Badge 
                                variant="outline" 
                                className={
                                  entry.status === 'completed' 
                                    ? 'bg-green-100 text-green-700 hover:bg-green-100' 
                                    : entry.status === 'modified' 
                                      ? 'bg-amber-100 text-amber-700 hover:bg-amber-100'
                                      : 'bg-blue-100 text-blue-700 hover:bg-blue-100'
                                }
                              >
                                {entry.status === 'completed' && 'Completed'}
                                {entry.status === 'modified' && 'Modified'}
                                {entry.status === 'active' && 'Active'}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        )
                      ))}
                    </>
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-4">No time clock entries found</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </ScrollArea>
          </CardContent>
          <CardFooter className="flex justify-between border-t pt-4">
            <div className="text-sm text-muted-foreground">
              Last updated: {format(new Date(), 'h:mm a')}
            </div>
            <div className="font-medium">
              Total: {timeClockHistory ? calculateTotalHours(timeClockHistory) : '0h 0m'}
            </div>
          </CardFooter>
        </Card>
      </div>
      
      {/* Clock In Dialog */}
      <Dialog open={clockInDialogOpen} onOpenChange={setClockInDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clock In</DialogTitle>
            <DialogDescription>
              You are clocking in at {format(new Date(), 'h:mm a')} on {format(new Date(), 'EEEE, MMMM d, yyyy')}
            </DialogDescription>
          </DialogHeader>
          
          {locationEnabled && currentLocation && (
            <div className="flex items-center text-sm text-muted-foreground mb-4">
              <MapPin className="h-4 w-4 mr-2" />
              <span>Location: {currentLocation.lat.toFixed(6)}, {currentLocation.lng.toFixed(6)}</span>
            </div>
          )}
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="notes">Notes (optional)</Label>
              <Input 
                id="notes" 
                placeholder="Add any notes about this clock in" 
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setClockInDialogOpen(false)}>Cancel</Button>
            <Button 
              onClick={submitClockIn}
              disabled={clockInMutation.isPending}
            >
              {clockInMutation.isPending ? 'Processing...' : 'Confirm Clock In'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Clock Out Dialog */}
      <Dialog open={clockOutDialogOpen} onOpenChange={setClockOutDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clock Out</DialogTitle>
            <DialogDescription>
              You are clocking out at {format(new Date(), 'h:mm a')} on {format(new Date(), 'EEEE, MMMM d, yyyy')}
            </DialogDescription>
          </DialogHeader>
          
          {activeEntry && (
            <div className="text-sm mb-4">
              <p>You clocked in at {format(parseISO(activeEntry.clock_in), 'h:mm a')}</p>
              <p className="font-medium">Duration: {formatDuration(activeEntry)}</p>
            </div>
          )}
          
          {locationEnabled && currentLocation && (
            <div className="flex items-center text-sm text-muted-foreground mb-4">
              <MapPin className="h-4 w-4 mr-2" />
              <span>Location: {currentLocation.lat.toFixed(6)}, {currentLocation.lng.toFixed(6)}</span>
            </div>
          )}
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="notes">Notes (optional)</Label>
              <Input 
                id="notes" 
                placeholder="Add any notes about this clock out" 
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setClockOutDialogOpen(false)}>Cancel</Button>
            <Button 
              onClick={submitClockOut}
              disabled={clockOutMutation.isPending}
            >
              {clockOutMutation.isPending ? 'Processing...' : 'Confirm Clock Out'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
