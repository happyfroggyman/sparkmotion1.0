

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
  ClipboardList,
  Loader2,
  UserCheck,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { getStaffSchedule, StaffClass, getStaffWeeklySchedule, WeeklySchedule, StaffScheduleItem } from '@/utils/scheduleUtils';
import { getInstructorName, getClassTypeName } from '@/utils/classDetailsUtils';
import { SubstituteRequestDialog } from '@/components/staff/SubstituteRequestDialog';

// Define the time clock entry type explicitly
type TimeClockEntry = {
  id: string;
  staff_id: string;
  gym_id: string;
  clock_in: string;
  clock_out: string | null;
  date: string;
  status: 'active' | 'completed' | 'modified';
  notes?: string | null;
  location_in?: { lat: number; lng: number } | null;
  location_out?: { lat: number; lng: number } | null;
  created_at?: string | null;
};

export function StaffTimeClock() {
  const [activeTab, setActiveTab] = useState('today');
  const [clockInDialogOpen, setClockInDialogOpen] = useState(false);
  const [clockOutDialogOpen, setClockOutDialogOpen] = useState(false);
  const [selectedClass, setSelectedClass] = useState<StaffClass | null>(null);
  const [selectedScheduleItem, setSelectedScheduleItem] = useState<StaffScheduleItem | null>(null);
  const [substituteRequestClass, setSubstituteRequestClass] = useState<StaffClass | null>(null);
  const [locationEnabled, setLocationEnabled] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [isFetchingLocation, setIsFetchingLocation] = useState(false);
  const [notes, setNotes] = useState('');
  const [currentWeekOffset, setCurrentWeekOffset] = useState(0);
  const [currentTime, setCurrentTime] = useState(new Date());
  
  const { user, profile, gymData } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  useEffect(() => {
    if ("geolocation" in navigator) {
      setLocationEnabled(true);
    } else {
      setLocationEnabled(false);
    }
  }, []);

  // Live time updates - update currentTime every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    
    return () => clearInterval(timer); // Cleanup on unmount
  }, []);

  // Function to fetch location asynchronously
  const fetchLocation = () => {
    if (!locationEnabled) return;
    
    setIsFetchingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCurrentLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
        setIsFetchingLocation(false);
      },
      (error) => {
        console.error("Error getting location:", error);
        setIsFetchingLocation(false);
        toast({
          title: "Location Error",
          description: "Could not access your location. Please enable location services.",
          variant: "destructive",
        });
      }
    );
  };
  
  // Modified to fix type inference issues
  const { data: activeEntry, isLoading: activeEntryLoading } = useQuery({
    queryKey: ['time-clock-active', user?.id, profile?.gym_id],
    queryFn: async (): Promise<TimeClockEntry | null> => {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }
      
      if (!profile?.gym_id) {
        console.error('No gym_id found for user:', user.id);
        throw new Error('User not associated with a gym');
      }

      console.log(`Fetching active time clock entry for staff_id: ${user.id}, gym_id: ${profile.gym_id}`);

      const { data, error } = await supabase
        .from('time_clock_entries')
        .select('*')
        .eq('staff_id', user.id)
        .eq('gym_id', profile.gym_id)
        .eq('status', 'active')
        .maybeSingle();

      if (error) {
        console.error('Error fetching active time clock entry:', error);
        throw error;
      }

      console.log('Active time clock entry:', data);
      return data as TimeClockEntry | null;
    },
    enabled: !!user?.id && !!profile?.gym_id
  });
  
  // Modified to fix type inference issues
  const { data: timeClockHistory, isLoading: historyLoading } = useQuery({
    queryKey: ['time-clock-history', user?.id, profile?.gym_id, activeTab],
    queryFn: async (): Promise<TimeClockEntry[]> => {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }
      
      if (!profile?.gym_id) {
        console.error('No gym_id found for user:', user.id);
        throw new Error('User not associated with a gym');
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

      console.log(`Fetching time clock history for staff_id: ${user.id}, gym_id: ${profile.gym_id} from ${format(startDate, 'yyyy-MM-dd')} to ${format(endDate, 'yyyy-MM-dd')}`);

      const { data, error } = await supabase
        .from('time_clock_entries')
        .select('*')
        .eq('staff_id', user.id)
        .eq('gym_id', profile.gym_id)
        .gte('date', format(startDate, 'yyyy-MM-dd'))
        .lte('date', format(endDate, 'yyyy-MM-dd'))
        .order('clock_in', { ascending: false });

      if (error) {
        console.error('Error fetching time clock history:', error);
        throw error;
      }

      console.log(`Found ${data?.length || 0} time clock entries`);
      return data as TimeClockEntry[] || [];
    },
    enabled: !!user?.id && !!profile?.gym_id
  });
  
  // Modified to open dialog immediately and fetch location asynchronously
  const handleClockIn = () => {
    setClockInDialogOpen(true);
    // Reset location state when opening dialog
    setCurrentLocation(null);
    setNotes('');
    // Start fetching location asynchronously
    fetchLocation();
  };
  
  // Modified to open dialog immediately and fetch location asynchronously
  const handleClockOut = () => {
    setClockOutDialogOpen(true);
    // Reset location state when opening dialog
    setCurrentLocation(null);
    setNotes('');
    // Start fetching location asynchronously
    fetchLocation();
  };
  
  // Modified to fix type inference issues
  const clockInMutation = useMutation({
    mutationFn: async (): Promise<TimeClockEntry> => {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }
      
      if (!profile?.gym_id) {
        console.error('No gym_id found for user:', user.id);
        throw new Error('User not associated with a gym');
      }

      const now = new Date();
      const entry = {
        staff_id: user.id,
        gym_id: profile.gym_id,
        clock_in: now.toISOString(),
        clock_out: null,
        date: format(now, 'yyyy-MM-dd'),
        status: 'active' as const,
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
      return data as TimeClockEntry;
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

  // Modified to fix type inference issues
  const clockOutMutation = useMutation({
    mutationFn: async (): Promise<TimeClockEntry> => {
      if (!user?.id || !activeEntry) {
        throw new Error('No active time clock entry found');
      }
      
      if (!profile?.gym_id) {
        console.error('No gym_id found for user:', user.id);
        throw new Error('User not associated with a gym');
      }

      const now = new Date();
      const updatedEntry = {
        clock_out: now.toISOString(),
        status: 'completed' as const,
        notes: notes || activeEntry.notes,
        location_out: currentLocation || null,
      };

      console.log('Updating time clock entry:', activeEntry.id, updatedEntry);

      const { data, error } = await supabase
        .from('time_clock_entries')
        .update(updatedEntry)
        .eq('id', activeEntry.id)
        .eq('gym_id', profile.gym_id)
        .eq('staff_id', user.id)
        .select()
        .single();

      if (error) {
        console.error('Error clocking out:', error);
        throw error;
      }

      console.log('Time clock entry updated:', data);
      return data as TimeClockEntry;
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
  
  const submitClockIn = async () => {
    clockInMutation.mutate();
  };
  
  const submitClockOut = async () => {
    clockOutMutation.mutate();
  };
  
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

  // Staff Weekly Schedule Query
  const { data: weeklySchedule, isLoading: scheduleLoading, error: scheduleError } = useQuery({
    queryKey: ['staff-weekly-schedule', user?.id, currentWeekOffset],
    queryFn: () => getStaffWeeklySchedule(user?.id || '', currentWeekOffset),
    enabled: !!user?.id,
    retry: 1,
  });

  // Substitute Requests Query - Fetch requests for current staff member's classes
  const { data: substituteRequests, isLoading: substituteRequestsLoading } = useQuery({
    queryKey: ['substitute-requests-staff', user?.id, profile?.gym_id],
    queryFn: async () => {
      if (!user?.id || !profile?.gym_id) return [];

      const { data, error } = await supabase
        .from('substitute_requests')
        .select('*')
        .eq('staff_id', user.id)
        .eq('gym_id', profile.gym_id);

      if (error) {
        console.error('Error fetching substitute requests:', error);
        return [];
      }

      return data || [];
    },
    enabled: !!user?.id && !!profile?.gym_id,
  });

  // Instructor Name Query - only fetch when dialog is open
  const { data: instructorName, isLoading: instructorLoading } = useQuery({
    queryKey: ['instructor-name', selectedClass?.instructor],
    queryFn: () => getInstructorName(selectedClass?.instructor || ''),
    enabled: !!selectedClass?.instructor,
    retry: 1,
  });

  // Class Type Name Query - only fetch when schedule dialog is open
  const { data: classTypeName, isLoading: classTypeLoading } = useQuery({
    queryKey: ['class-type-name', selectedScheduleItem?.class_type_id],
    queryFn: () => getClassTypeName(selectedScheduleItem?.class_type_id || ''),
    enabled: !!selectedScheduleItem?.class_type_id,
    retry: 1,
  });

  // Helper function to get substitute request status for a class
  const getSubstituteRequestStatus = (classId: string) => {
    if (!substituteRequests) return null;
    
    // Find the most recent request for this class
    const classRequest = substituteRequests
      .filter(req => req.class_id === classId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0];
    
    return classRequest || null;
  };

  // Helper function to get button text and variant based on request status
  const getButtonConfig = (classId: string) => {
    const request = getSubstituteRequestStatus(classId);
    
    if (!request) {
      return {
        text: 'Request Substitute',
        variant: 'outline' as const,
        disabled: false,
      };
    }
    
    switch (request.status) {
      case 'pending':
        return {
          text: 'Pending Substitute Approval',
          variant: 'outline' as const,
          disabled: true,
        };
      case 'approved':
        return {
          text: 'Substitute Approved',
          variant: 'outline' as const,
          disabled: true,
        };
      case 'denied':
        return {
          text: 'Request Substitute',
          variant: 'outline' as const,
          disabled: false,
        };
      default:
        return {
          text: 'Request Substitute',
          variant: 'outline' as const,
          disabled: false,
        };
    }
  };

  if (scheduleError) {
    toast({
      title: 'Error',
      description: 'Failed to load schedule. Please try again.',
      variant: 'destructive',
    });
  }
  
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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
              {format(currentTime, 'h:mm a')}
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
                      
                      {timeClockHistory.map(entry => 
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
                      )}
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
      
      {/* Staff Schedule Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-primary" />
                My Schedule
              </CardTitle>
              <CardDescription>
                {weeklySchedule ? weeklySchedule.weekLabel : 'View your assigned classes'}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentWeekOffset(prev => prev - 1)}
                disabled={scheduleLoading}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentWeekOffset(0)}
                disabled={scheduleLoading || currentWeekOffset === 0}
              >
                This Week
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentWeekOffset(prev => prev + 1)}
                disabled={scheduleLoading}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {scheduleLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              <span>Loading schedule...</span>
            </div>
          ) : weeklySchedule && weeklySchedule.scheduleItems.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Class Name</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Day</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Enrolled / Max Students</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {weeklySchedule.scheduleItems.map((scheduleItem) => (
                  <TableRow key={scheduleItem.id}>
                    <TableCell 
                      className="font-medium cursor-pointer hover:text-primary"
                      onClick={() => setSelectedScheduleItem(scheduleItem)}
                    >
                      {scheduleItem.class_name || 'Unassigned'}
                    </TableCell>
                    <TableCell className="font-medium">
                      {format(new Date(scheduleItem.date), 'MMM d, yyyy')}
                    </TableCell>
                    <TableCell>
                      {format(new Date(scheduleItem.date), 'EEEE')}
                    </TableCell>
                    <TableCell>
                      {format(new Date(`2000-01-01T${scheduleItem.start_time}`), 'h:mm a')} - {format(new Date(`2000-01-01T${scheduleItem.end_time}`), 'h:mm a')}
                    </TableCell>
                    <TableCell>
                      {scheduleItem.class_id ? `${scheduleItem.enrolled_students || 0} / ${scheduleItem.max_students || 0}` : 'N/A'}
                    </TableCell>
                    <TableCell>
                      {scheduleItem.class_id && !substituteRequestsLoading ? (
                        (() => {
                          const buttonConfig = getButtonConfig(scheduleItem.class_id);
                          const request = getSubstituteRequestStatus(scheduleItem.class_id);
                          
                          return (
                            <Button
                              size="sm"
                              variant={buttonConfig.variant}
                              onClick={() => !buttonConfig.disabled && scheduleItem.class_name && setSubstituteRequestClass({
                                id: scheduleItem.class_id!,
                                name: scheduleItem.class_name,
                                gym_id: scheduleItem.gym_id,
                                max_students: scheduleItem.max_students || 0,
                                start_time: scheduleItem.start_time,
                                end_time: scheduleItem.end_time,
                                day_of_week: format(new Date(scheduleItem.date), 'EEEE'),
                                date: scheduleItem.date,
                                instructor: scheduleItem.staff_id,
                                created_at: new Date().toISOString(),
                                is_recurring: false,
                                class_type_id: scheduleItem.class_type_id,
                                enrolled_students: scheduleItem.enrolled_students || 0
                              })}
                              disabled={buttonConfig.disabled}
                              className={`${
                                request?.status === 'pending' 
                                  ? 'text-amber-600 hover:text-amber-700 border-amber-300' 
                                  : request?.status === 'approved'
                                    ? 'text-green-600 hover:text-green-700 border-green-300'
                                    : 'text-primary hover:text-primary-foreground'
                              }`}
                            >
                              <UserCheck className="h-4 w-4 mr-1" />
                              {buttonConfig.text}
                            </Button>
                          );
                        })()
                      ) : substituteRequestsLoading ? (
                        <div className="flex items-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span className="text-sm">Loading...</span>
                        </div>
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Calendar className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>No scheduled classes found for {weeklySchedule?.weekLabel.toLowerCase()}.</p>
              <p className="text-sm">Contact your administrator to get classes assigned.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Schedule Item Details Dialog */}
      <Dialog open={!!selectedScheduleItem} onOpenChange={() => setSelectedScheduleItem(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Schedule Details</DialogTitle>
            <DialogDescription>
              View complete information about this scheduled class
            </DialogDescription>
          </DialogHeader>
          {selectedScheduleItem && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-4">
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Class Name</Label>
                  <p className="font-medium">{selectedScheduleItem.class_name || 'Unassigned'}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Date</Label>
                  <p>{format(new Date(selectedScheduleItem.date), 'EEEE, MMMM d, yyyy')}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Time</Label>
                  <p>
                    {format(new Date(`2000-01-01T${selectedScheduleItem.start_time}`), 'h:mm a')} - {format(new Date(`2000-01-01T${selectedScheduleItem.end_time}`), 'h:mm a')}
                  </p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Enrollment</Label>
                  <p>
                    {selectedScheduleItem.class_id 
                      ? `${selectedScheduleItem.enrolled_students || 0} / ${selectedScheduleItem.max_students || 0} students`
                      : 'Not applicable'}
                  </p>
                </div>
              </div>
              <div className="space-y-4">
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Schedule Type</Label>
                  <p>{selectedScheduleItem.class_id ? 'Class Assignment' : 'Open Schedule'}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Day of Week</Label>
                  <p>{format(new Date(selectedScheduleItem.date), 'EEEE')}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Class Type</Label>
                  {classTypeLoading ? (
                    <div className="flex items-center gap-2">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      <span className="text-sm">Loading...</span>
                    </div>
                  ) : selectedScheduleItem.class_type_id ? (
                    <p>{classTypeName || 'Unknown class type'}</p>
                  ) : (
                    <p>Not specified</p>
                  )}
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Status</Label>
                  <p className="flex items-center gap-2">
                    <Badge variant={selectedScheduleItem.class_id ? "default" : "secondary"}>
                      {selectedScheduleItem.class_id ? "Assigned" : "Available"}
                    </Badge>
                  </p>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedScheduleItem(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      <Dialog open={clockInDialogOpen} onOpenChange={setClockInDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clock In</DialogTitle>
            <DialogDescription>
              You are clocking in at {format(new Date(), 'h:mm a')} on {format(new Date(), 'EEEE, MMMM d, yyyy')}
            </DialogDescription>
          </DialogHeader>
          
          {locationEnabled && (
            <div className="flex items-center text-sm text-muted-foreground mb-4">
              <MapPin className="h-4 w-4 mr-2" />
              {isFetchingLocation ? (
                <span className="flex items-center">
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Fetching location...
                </span>
              ) : currentLocation ? (
                <span>Location: {currentLocation.lat.toFixed(6)}, {currentLocation.lng.toFixed(6)}</span>
              ) : (
                <span>Location not available</span>
              )}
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
          
          {locationEnabled && (
            <div className="flex items-center text-sm text-muted-foreground mb-4">
              <MapPin className="h-4 w-4 mr-2" />
              {isFetchingLocation ? (
                <span className="flex items-center">
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Fetching location...
                </span>
              ) : currentLocation ? (
                <span>Location: {currentLocation.lat.toFixed(6)}, {currentLocation.lng.toFixed(6)}</span>
              ) : (
                <span>Location not available</span>
              )}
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

      {/* Substitute Request Dialog */}
      {substituteRequestClass && (
        <SubstituteRequestDialog
          classItem={substituteRequestClass}
          isOpen={!!substituteRequestClass}
          onClose={() => setSubstituteRequestClass(null)}
        />
      )}
    </div>
  );
}
