import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { ArrowLeft, Calendar, Clock, MapPin, Users, UserPlus, UserX, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { format, parseISO } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import StudentSignupDialog from './StudentSignupDialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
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
import { useAuth } from '@/contexts/AuthContext';
import { getAvatarUrlWithFallback, handleAvatarError } from '@/utils/avatarUtils';

interface Event {
  id: string;
  name: string;
  type: string;
  date: string | null;
  start_time: string;
  end_time: string;
  is_recurring: boolean;
  day_of_week: string | null;
  location: string;
  description: string | null;
  max_participants: number;
  gym_id: string;
  created_at: string;
}

interface EventInstance {
  id: string;
  event_id: string;
  date: string;
  start_time: string;
  end_time: string;
  created_at: string;
  event?: Event; // Optional joined event data
}

interface Student {
  id: string;
  first_name: string;
  last_name: string;
  registration_date: string;
  attended: boolean | null;
  registration_id?: string;
  avatar_url?: string | null;
}

const EventDetails = () => {
  const { eventId } = useParams<{ eventId: string }>();
  const [event, setEvent] = useState<Event | null>(null);
  const [currentInstance, setCurrentInstance] = useState<EventInstance | null>(null);
  const [upcomingInstances, setUpcomingInstances] = useState<EventInstance[]>([]);
  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [registeredStudents, setRegisteredStudents] = useState<Student[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [showSignupDialog, setShowSignupDialog] = useState(false);
  const [removingStudent, setRemovingStudent] = useState<string | null>(null);
  const [studentToRemove, setStudentToRemove] = useState<{id: string, name: string, registrationId: string} | null>(null);
  const [showRemoveDialog, setShowRemoveDialog] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { profile } = useAuth();

  useEffect(() => {
    const fetchEventDetails = async () => {
      if (!eventId) return;

      setLoading(true);
      try {
        // Fetch event details
        const { data, error } = await supabase
          .from('events')
          .select('*')
          .eq('id', eventId)
          .single();

        if (error) {
          throw error;
        }

        console.log('Fetched event details:', data);
        setEvent(data);

        // Try to generate or fetch event instances
        await handleEventInstances(data.id, data.is_recurring);
      } catch (error: any) {
        console.error('Error fetching event details:', error);
        toast({
          title: "Error",
          description: "Could not load event details",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchEventDetails();
  }, [eventId, toast]);

  // Fetch or create event instances for a given event
  const handleEventInstances = async (eventId: string, isRecurring: boolean) => {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      // For recurring events, fetch upcoming instances
      if (isRecurring) {
        const { data: instances, error } = await supabase
          .from('event_instances')
          .select('*')
          .eq('event_id', eventId)
          .gte('date', today)
          .order('date', { ascending: true });

        if (error) {
          throw error;
        }

        console.log('Fetched event instances:', instances);
        
        if (instances && instances.length > 0) {
          setUpcomingInstances(instances);
          setCurrentInstance(instances[0]); // Set closest upcoming instance as current
          setSelectedInstanceId(instances[0].id);
          
          // Fetch registered students for the current instance
          await fetchRegisteredStudents(eventId, instances[0].id);
        } else {
          console.log('No upcoming instances found for event:', eventId);
          // Just show registrations for the event
          await fetchRegisteredStudents(eventId);
        }
      } else {
        // For non-recurring events, get or create a single instance
        const { data: existingInstance, error: checkError } = await supabase
          .from('event_instances')
          .select('*')
          .eq('event_id', eventId)
          .maybeSingle();
          
        if (checkError && checkError.code !== 'PGRST116') {
          throw checkError;
        }
        
        if (existingInstance) {
          console.log('Found existing instance for non-recurring event:', existingInstance);
          setCurrentInstance(existingInstance);
          setSelectedInstanceId(existingInstance.id);
          setUpcomingInstances([existingInstance]);
          
          // Fetch registered students for this instance
          await fetchRegisteredStudents(eventId, existingInstance.id);
        } else {
          // If no instance, just show registrations for the event 
          await fetchRegisteredStudents(eventId);
        }
      }
    } catch (error: any) {
      console.error('Error handling event instances:', error);
      // If we can't access instances, just get registrations for the event
      await fetchRegisteredStudents(eventId);
      
      // Show specific error message if the table doesn't exist
      if (error.code === '42P01') {
        toast({
          title: "Database Setup Required",
          description: "The event_instances table needs to be created. Run the SQL migration.",
          variant: "destructive",
        });
      }
    }
  };

  const fetchRegisteredStudents = async (eventId: string, instanceId: string | null = null) => {
    setLoadingStudents(true);
    try {
      console.log(`Fetching registered students for event ID: ${eventId}, instance ID: ${instanceId}`);
      
      let query;
      
      // If we have an instance ID, query by that
      if (instanceId) {
        query = supabase
          .from('event_registrations')
          .select(`
            id,
            registration_date,
            attended,
            students:student_id (
              id,
              first_name,
              last_name,
              avatar_url
            )
          `)
          .eq('event_instance_id', instanceId);
      } else {
        // Otherwise fall back to querying by event_id (legacy data)
        // @ts-ignore - Complex nested query causing type issues
        query = supabase
          .from('event_registrations')
          .select(`
            id,
            registration_date,
            attended,
            students:student_id (
              id,
              first_name,
              last_name,
              avatar_url
            )
          `)
          .eq('event_id', eventId);
      }
      
      const { data, error } = await query;

      if (error) {
        // Check if the error is because event_instance_id column doesn't exist
        if (error.code === '42703' && error.message?.includes('event_instance_id')) {
          console.log('event_instance_id column does not exist, falling back to event_id query');
          
          // Fall back to querying by event_id
          const { data: fallbackData, error: fallbackError } = await supabase
            .from('event_registrations')
            .select(`
              id,
              registration_date,
              attended,
              students:student_id (
                id,
                first_name,
                last_name,
                avatar_url
              )
            `)
            .eq('event_id', eventId);
            
          if (fallbackError) throw fallbackError;
          
          // Transform the data
          const transformedData: Student[] = (fallbackData || []).map((item: any) => ({
            id: item.students.id,
            first_name: item.students.first_name,
            last_name: item.students.last_name,
            avatar_url: item.students.avatar_url,
            registration_date: item.registration_date,
            attended: item.attended,
            registration_id: item.id,
          }));
          
          setRegisteredStudents(transformedData);
          console.log(`Found ${transformedData.length} registered students with fallback query`);
          return;
        }
        throw error;
      }

      // Transform the data to match the Student interface
      const transformedData: Student[] = (data || []).map((item: any) => ({
        id: item.students.id,
        first_name: item.students.first_name,
        last_name: item.students.last_name,
        avatar_url: item.students.avatar_url,
        registration_date: item.registration_date,
        attended: item.attended,
        registration_id: item.id,
      }));

      console.log(`Found ${transformedData.length} registered students`);
      
      // Log detailed student information for verification
      transformedData.forEach((student, index) => {
        console.log(`Student ${index + 1}: ID=${student.id}, Name=${student.first_name} ${student.last_name}, Avatar=${student.avatar_url}, RegistrationID=${student.registration_id}`);
      });

      setRegisteredStudents(transformedData);
    } catch (error: any) {
      console.error('Error fetching registered students:', error);
      toast({
        title: "Error",
        description: "Could not load registered students",
        variant: "destructive",
      });
      setRegisteredStudents([]);
    } finally {
      setLoadingStudents(false);
    }
  };

  const handleChangeInstance = (instanceId: string) => {
    setSelectedInstanceId(instanceId);
    const instance = upcomingInstances.find(i => i.id === instanceId);
    if (instance) {
      setCurrentInstance(instance);
      fetchRegisteredStudents(eventId!, instanceId);
    }
  };

  const handleOpenRemoveDialog = (registrationId: string, studentName: string, studentId: string) => {
    setStudentToRemove({
      id: studentId,
      name: studentName,
      registrationId: registrationId
    });
    setShowRemoveDialog(true);
  };

  const handleRemoveStudent = async () => {
    if (!studentToRemove) return;
    
    const { registrationId, name } = studentToRemove;
    setRemovingStudent(registrationId);
    setShowRemoveDialog(false);
    
    try {
      console.log(`Starting removal process for student "${name}" with registration ID: ${registrationId}`);
      
      // Delete the registration
      const { error: deleteError } = await supabase
        .from('event_registrations')
        .delete()
        .eq('id', registrationId);
      
      if (deleteError) {
        throw new Error(`Deletion failed: ${deleteError.message}`);
      }
      
      toast({
        title: "Success",
        description: `${name} has been removed from the event`,
        variant: "default",
      });
      
      // Refresh the students list
      if (currentInstance) {
        await fetchRegisteredStudents(eventId!, currentInstance.id);
      } else {
        await fetchRegisteredStudents(eventId!);
      }
    } catch (error: any) {
      console.error('Error removing student:', error);
      toast({
        title: "Error",
        description: `Failed to remove student: ${error.message}`,
        variant: "destructive",
      });
      
      // Refresh the list anyway to ensure UI is in sync
      if (currentInstance) {
        await fetchRegisteredStudents(eventId!, currentInstance.id);
      } else {
        await fetchRegisteredStudents(eventId!);
      }
    } finally {
      setRemovingStudent(null);
    }
  };

  // Format event type to be properly capitalized
  const formatEventType = (type: string) => {
    if (!type) return '';
    return type
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  // Format time for display
  const formatTime = (timeString: string) => {
    try {
      const [hours, minutes] = timeString.split(':');
      return new Date(0, 0, 0, parseInt(hours), parseInt(minutes)).toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      });
    } catch (e) {
      return timeString;
    }
  };

  // Format date for display - This function now handles timezone properly
  const formatDate = (dateString: string) => {
    try {
      // Create the date object using the date string
      // The date string should be in ISO format (YYYY-MM-DD)
      // By appending 'T12:00:00' we create a date at noon to avoid any timezone issues
      const dateWithTime = `${dateString}T12:00:00`;
      return format(new Date(dateWithTime), 'EEEE, MMMM d, yyyy');
    } catch (e) {
      console.error('Error formatting date:', e, dateString);
      return dateString;
    }
  };

  // Format day of week for display
  const formatDayOfWeek = (day: string | null) => {
    if (!day) return '';
    return day.charAt(0).toUpperCase() + day.slice(1);
  };

  // Helper function to get initials for avatar fallback
  const getInitials = (firstName: string, lastName: string): string => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  // Handle going back to previous page
  const handleGoBack = () => {
    navigate(-1); // Navigate back to previous page
  };
  
  const handleOpenSignupDialog = () => {
    if (!currentInstance) {
      toast({
        title: "No Event Instance",
        description: "No event instance is available. Check back later as instances are automatically generated daily.",
        variant: "destructive",
      });
      return;
    }
    setShowSignupDialog(true);
  };
  
  const handleCloseSignupDialog = () => {
    setShowSignupDialog(false);
  };
  
  const handleStudentRegistered = () => {
    if (event) {
      if (currentInstance) {
        console.log('New student registered, refreshing student list');
        fetchRegisteredStudents(event.id, currentInstance.id);
      } else {
        fetchRegisteredStudents(event.id);
      }
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center h-[calc(100vh-200px)]">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
        </div>
      </DashboardLayout>
    );
  }

  if (!event) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center h-[calc(100vh-200px)]">
          <h1 className="text-2xl font-bold mb-4">Event not found</h1>
          <Button onClick={handleGoBack}>Go Back</Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container max-w-4xl py-6">
        <Button
          variant="outline"
          className="mb-6"
          onClick={handleGoBack}
        >
          <ArrowLeft className="h-4 w-4 mr-2" /> Back
        </Button>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex justify-between items-start">
              <div>
                <CardTitle className="text-2xl font-bold">{event.name}</CardTitle>
                <CardDescription className="mt-1">
                  {formatEventType(event.type)}
                  {event.is_recurring && (
                    <Badge variant="outline" className="ml-2">Recurring</Badge>
                  )}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4">
              {event?.is_recurring && upcomingInstances.length > 0 && (
                <div className="mb-4">
                  <label htmlFor="instance-select" className="block text-sm font-medium mb-2">
                    Select Event Date:
                  </label>
                  <select
                    id="instance-select"
                    className="w-full rounded-md border border-input bg-background px-3 py-2"
                    value={selectedInstanceId || ''}
                    onChange={(e) => handleChangeInstance(e.target.value)}
                  >
                    {upcomingInstances.map((instance) => (
                      <option key={instance.id} value={instance.id}>
                        {format(new Date(instance.date), 'MMMM d, yyyy')}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center">
                <Calendar className="h-5 w-5 mr-2 text-muted-foreground" />
                <span>
                  {currentInstance 
                    ? formatDate(currentInstance.date)
                    : event?.is_recurring 
                      ? `Every ${formatDayOfWeek(event.day_of_week)}`
                      : event?.date 
                        ? format(new Date(event.date), 'MMMM d, yyyy')
                        : 'Date not specified'}
                </span>
              </div>

              <div className="flex items-center">
                <Clock className="h-5 w-5 mr-2 text-muted-foreground" />
                <span>
                  {currentInstance
                    ? `${formatTime(currentInstance.start_time)} - ${formatTime(currentInstance.end_time)}`
                    : `${formatTime(event?.start_time || '')} - ${formatTime(event?.end_time || '')}`}
                </span>
              </div>

              <div className="flex items-center">
                <MapPin className="h-5 w-5 mr-2 text-muted-foreground" />
                <span>{event.location}</span>
              </div>

              <div className="flex items-center">
                <Users className="h-5 w-5 mr-2 text-muted-foreground" />
                <span>Maximum Participants: {event.max_participants}</span>
              </div>

              <Separator />

              <div>
                <h3 className="text-lg font-semibold mb-2">Description</h3>
                <div className="text-muted-foreground">
                  {event.description || 'No description provided.'}
                </div>
              </div>

              <Separator />

              <div>
                <div className="flex justify-between items-center mb-2">
                  <h3 className="text-lg font-semibold">Registered Students</h3>
                  <Button 
                    size="sm" 
                    onClick={handleOpenSignupDialog}
                    disabled={!profile?.gym_id || !currentInstance || registeredStudents.length >= (event?.max_participants || 0)}
                  >
                    <UserPlus className="h-4 w-4 mr-2" /> 
                    Register Student
                  </Button>
                </div>
                
                {registeredStudents.length >= (event?.max_participants || 0) && (
                  <div className="text-yellow-500 text-sm mb-2">
                    This event has reached its maximum capacity.
                  </div>
                )}
                
                {loadingStudents ? (
                  <div className="flex justify-center py-4">
                    <div className="animate-spin h-6 w-6 border-4 border-primary border-t-transparent rounded-full"></div>
                  </div>
                ) : registeredStudents.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[250px]">Name</TableHead>
                        <TableHead>Registration Date</TableHead>
                        <TableHead>Attendance</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {registeredStudents.map((registration) => (
                        <TableRow key={registration.id}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Avatar className="h-8 w-8">
                                <AvatarImage 
                                  src={getAvatarUrlWithFallback(registration.avatar_url, `${registration.first_name} ${registration.last_name}`)} 
                                  alt={`${registration.first_name} ${registration.last_name}`}
                                  onError={(e) => handleAvatarError(e, `${registration.first_name} ${registration.last_name}`)}
                                />
                                <AvatarFallback>{getInitials(registration.first_name, registration.last_name)}</AvatarFallback>
                              </Avatar>
                              <span>{registration.first_name} {registration.last_name}</span>
                            </div>
                          </TableCell>
                          <TableCell>{format(new Date(registration.registration_date), 'MMM d, yyyy')}</TableCell>
                          <TableCell>
                            <div className="inline-block">
                              {registration.attended === true ? (
                                <Badge variant="default" className="bg-green-100 text-green-800">Attended</Badge>
                              ) : registration.attended === false ? (
                                <Badge variant="destructive" className="bg-red-100 text-red-800">Missed</Badge>
                              ) : (
                                <Badge variant="outline" className="bg-gray-100">Upcoming</Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button 
                                    variant="destructive" 
                                    size="icon"
                                    className="h-7 w-7"
                                    onClick={() => handleOpenRemoveDialog(
                                      registration.registration_id!, 
                                      `${registration.first_name} ${registration.last_name}`,
                                      registration.id
                                    )}
                                    disabled={!!removingStudent}
                                  >
                                    {removingStudent === registration.registration_id ? (
                                      <div className="h-3 w-3 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                                    ) : (
                                      <Trash2 className="h-3 w-3" />
                                    )}
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <div>Remove student from event</div>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-muted-foreground py-4 text-center">No students registered for this event yet.</div>
                )}
              </div>
              
              {event.is_recurring && upcomingInstances.length > 0 && (
                <>
                  <Separator />
                  <div>
                    <h3 className="text-lg font-semibold mb-2">Upcoming Instances</h3>
                    <div className="overflow-auto max-h-60">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Time</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {upcomingInstances.map((instance) => (
                            <TableRow 
                              key={instance.id}
                              className={selectedInstanceId === instance.id ? "bg-muted" : ""}
                              onClick={() => handleChangeInstance(instance.id)}
                              style={{ cursor: 'pointer' }}
                            >
                              <TableCell>{formatDate(instance.date)}</TableCell>
                              <TableCell>{formatTime(instance.start_time)} - {formatTime(instance.end_time)}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                </>
              )}
            </div>
          </CardContent>
          <CardFooter>
            <Button onClick={handleGoBack}>Close</Button>
          </CardFooter>
        </Card>
        
        {/* Student Signup Dialog */}
        {showSignupDialog && event && currentInstance && profile?.gym_id && (
          <StudentSignupDialog 
            open={showSignupDialog}
            onClose={handleCloseSignupDialog}
            eventId={event.id}
            eventInstanceId={currentInstance.id}
            gymId={profile.gym_id}
            onStudentRegistered={handleStudentRegistered}
          />
        )}

        {/* Student Removal Confirmation Dialog */}
        <AlertDialog open={showRemoveDialog} onOpenChange={setShowRemoveDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remove Student</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to remove {studentToRemove?.name} from this event? 
                This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleRemoveStudent}>Remove</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </DashboardLayout>
  );
};

export default EventDetails;
