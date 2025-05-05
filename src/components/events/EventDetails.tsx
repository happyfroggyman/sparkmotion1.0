import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { ArrowLeft, Calendar, Clock, MapPin, Users, UserPlus, UserX, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import StudentSignupDialog from './StudentSignupDialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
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
  registration_id?: string; // Added to store the registration ID for removal
}

// Define the Registration interface with event_instance_id
interface Registration {
  id: string;
  event_id?: string; // Keep for backward compatibility
  event_instance_id?: string; // New field
  student_id: string;
  registration_date: string;
  attended: boolean | null;
  notes: string | null;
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

        // Fetch or create event instances for the event
        await fetchEventInstances(data.id, data.is_recurring);
      } catch (error: any) {
        console.error('Error fetching event details:', error);
        toast({
          title: 'Error',
          description: 'Could not load event details',
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    };

    fetchEventDetails();
  }, [eventId, toast]);

  // Fetch or create event instances for a given event
  const fetchEventInstances = async (eventId: string, isRecurring: boolean) => {
    try {
      // For recurring events, fetch upcoming instances
      if (isRecurring) {
        const { data: instances, error } = await supabase
          .from('event_instances')
          .select('*')
          .eq('event_id', eventId)
          .gte('date', new Date().toISOString().split('T')[0])
          .order('date', { ascending: true });

        if (error) throw error;

        console.log('Fetched event instances:', instances);
        
        if (instances && instances.length > 0) {
          setUpcomingInstances(instances);
          setCurrentInstance(instances[0]); // Set closest upcoming instance as current
          setSelectedInstanceId(instances[0].id);
          
          // Fetch registered students for the current instance
          await fetchRegisteredStudents(eventId, instances[0].id);
        } else {
          // If no instances were found, generate them
          console.log('No instances found, attempting to generate instances');
          await generateInstances(eventId);
        }
      } else {
        // For non-recurring events, create a single instance if it doesn't exist
        const { data: existingInstance, error: checkError } = await supabase
          .from('event_instances')
          .select('*')
          .eq('event_id', eventId)
          .maybeSingle();
          
        if (checkError) throw checkError;
        
        if (existingInstance) {
          console.log('Found existing instance for non-recurring event:', existingInstance);
          setCurrentInstance(existingInstance);
          setSelectedInstanceId(existingInstance.id);
          
          // Fetch registered students for this instance
          await fetchRegisteredStudents(eventId, existingInstance.id);
        } else {
          // Create a new instance for this non-recurring event
          const { data: eventData } = await supabase
            .from('events')
            .select('date, start_time, end_time')
            .eq('id', eventId)
            .single();
            
          if (!eventData || !eventData.date) {
            throw new Error('Event data not found or date is missing');
          }
          
          const { data: newInstance, error: createError } = await supabase
            .from('event_instances')
            .insert({
              event_id: eventId,
              date: eventData.date,
              start_time: eventData.start_time,
              end_time: eventData.end_time
            })
            .select()
            .single();
            
          if (createError) throw createError;
          
          console.log('Created new instance for non-recurring event:', newInstance);
          setCurrentInstance(newInstance);
          setSelectedInstanceId(newInstance.id);
          
          // Fetch registered students for the new instance
          await fetchRegisteredStudents(eventId, newInstance.id);
        }
      }
    } catch (error: any) {
      console.error('Error handling event instances:', error);
      toast({
        title: 'Error',
        description: 'Could not load event instances',
        variant: 'destructive',
      });
    }
  };

  // Generate instances for an event using the database function
  const generateInstances = async (eventId: string) => {
    try {
      // Call our function to generate instances for the next 4 weeks
      const today = new Date().toISOString().split('T')[0];
      const fourWeeksLater = new Date();
      fourWeeksLater.setDate(fourWeeksLater.getDate() + 28);
      
      const { data, error } = await supabase.rpc(
        'generate_event_instances',
        { 
          start_date: today,
          end_date: fourWeeksLater.toISOString().split('T')[0]
        }
      );
      
      if (error) throw error;
      
      console.log(`Generated ${data} new event instances`);
      
      // Fetch the newly generated instances
      const { data: instances, error: fetchError } = await supabase
        .from('event_instances')
        .select('*')
        .eq('event_id', eventId)
        .gte('date', today)
        .order('date', { ascending: true });
        
      if (fetchError) throw fetchError;
      
      console.log('Fetched newly generated instances:', instances);
      
      if (instances && instances.length > 0) {
        setUpcomingInstances(instances);
        setCurrentInstance(instances[0]);
        setSelectedInstanceId(instances[0].id);
        
        // Fetch registered students for the current instance
        await fetchRegisteredStudents(eventId, instances[0].id);
      } else {
        console.error('No instances were generated');
        toast({
          title: 'Error',
          description: 'Could not generate event instances',
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      console.error('Error generating instances:', error);
      toast({
        title: 'Error',
        description: `Failed to generate instances: ${error.message}`,
        variant: 'destructive',
      });
    }
  };

  const fetchRegisteredStudents = async (eventId: string, instanceId: string | null = null) => {
    setLoadingStudents(true);
    try {
      console.log(`Fetching registered students for event ID: ${eventId}, instance ID: ${instanceId}`);
      
      // Build the query based on available parameters
      let query = supabase
        .from('event_registrations')
        .select(`
          id,
          registration_date,
          attended,
          students:student_id (
            id,
            first_name,
            last_name
          )
        `);
        
      // If we have an instance ID, query by that
      if (instanceId) {
        query = query.eq('event_instance_id', instanceId);
      } else {
        // Otherwise query by event ID (legacy data)
        query = query.eq('event_id', eventId);
      }
      
      const { data, error } = await query;

      if (error) {
        throw error;
      }

      // Transform the data to match the Student interface
      const transformedData: Student[] = data.map((item: any) => ({
        id: item.students.id,
        first_name: item.students.first_name,
        last_name: item.students.last_name,
        registration_date: item.registration_date,
        attended: item.attended,
        registration_id: item.id, // Store the registration ID
      }));

      console.log(`Found ${transformedData.length} registered students`);
      
      // Log detailed student information for verification
      transformedData.forEach((student, index) => {
        console.log(`Student ${index + 1}: ID=${student.id}, Name=${student.first_name} ${student.last_name}, RegistrationID=${student.registration_id}`);
      });

      setRegisteredStudents(transformedData);
    } catch (error: any) {
      console.error('Error fetching registered students:', error);
      toast({
        title: 'Error',
        description: 'Could not load registered students',
        variant: 'destructive',
      });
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
      
      // Verify the registration exists before attempting to delete
      const { data: registrationData, error: registrationError } = await supabase
        .from('event_registrations')
        .select('*')
        .eq('id', registrationId)
        .single();
      
      if (registrationError) {
        if (registrationError.code === 'PGRST116') {
          console.error('Registration not found in database:', registrationError);
          toast({
            title: 'Error',
            description: `Registration record no longer exists for ${name}`,
            variant: 'destructive',
          });
          // Refresh the students list to ensure UI is in sync with database
          if (event && currentInstance) {
            console.log('Refreshing student list after registration not found');
            await fetchRegisteredStudents(event.id, currentInstance.id);
          }
          return;
        }
        throw new Error(`Error fetching registration: ${registrationError.message}`);
      }
      
      console.log('Found registration to delete:', registrationData);
      
      // Execute the deletion
      console.log(`Deleting registration with ID: ${registrationId}`);
      const { error: deleteError, count } = await supabase
        .from('event_registrations')
        .delete({ count: 'exact' })
        .eq('id', registrationId);
      
      if (deleteError) {
        throw new Error(`Deletion failed: ${deleteError.message}`);
      }
      
      console.log(`Deletion successful. Rows affected: ${count}`);
      
      // Verify the deletion by checking if the record still exists
      const { data: verifyData, error: verifyError } = await supabase
        .from('event_registrations')
        .select('id')
        .eq('id', registrationId);
      
      if (verifyError) {
        console.warn('Error during verification check:', verifyError);
      } else {
        console.log(`Verification check: ${verifyData?.length === 0 ? 'Record deleted successfully' : 'Record still exists!'}`);
        
        if (verifyData && verifyData.length > 0) {
          console.warn('Warning: Record still exists after deletion!');
        }
      }
      
      toast({
        title: 'Success',
        description: `${name} has been removed from the event`,
        variant: 'default',
      });
      
      // Update UI after successful deletion
      if (event && currentInstance) {
        console.log('Refreshing student list after successful deletion');
        await fetchRegisteredStudents(event.id, currentInstance.id);
      }
    } catch (error: any) {
      console.error('Error removing student:', error);
      toast({
        title: 'Error',
        description: `Failed to remove student: ${error.message}`,
        variant: 'destructive',
      });
      
      // Refresh the list anyway to ensure UI is in sync
      if (event && currentInstance) {
        console.log('Refreshing student list after error');
        await fetchRegisteredStudents(event.id, currentInstance.id);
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

  // Format day of week for display
  const formatDayOfWeek = (day: string | null) => {
    if (!day) return '';
    return day.charAt(0).toUpperCase() + day.slice(1);
  };

  const handleGoBack = () => {
    navigate(-1);
  };
  
  const handleOpenSignupDialog = () => {
    setShowSignupDialog(true);
  };
  
  const handleCloseSignupDialog = () => {
    setShowSignupDialog(false);
  };
  
  const handleStudentRegistered = () => {
    if (event && currentInstance) {
      console.log('New student registered, refreshing student list');
      fetchRegisteredStudents(event.id, currentInstance.id);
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
                    ? format(new Date(currentInstance.date), 'MMMM d, yyyy')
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
                <p className="text-muted-foreground">
                  {event.description || 'No description provided.'}
                </p>
              </div>

              <Separator />

              <div>
                <div className="flex justify-between items-center mb-2">
                  <h3 className="text-lg font-semibold">Registered Students</h3>
                  <Button 
                    size="sm" 
                    onClick={handleOpenSignupDialog}
                    disabled={!currentInstance || registeredStudents.length >= (event?.max_participants || 0)}
                  >
                    <UserPlus className="h-4 w-4 mr-2" /> 
                    Register Student
                  </Button>
                </div>
                
                {registeredStudents.length >= (event?.max_participants || 0) && (
                  <p className="text-yellow-500 text-sm mb-2">
                    This event has reached its maximum capacity.
                  </p>
                )}
                
                {loadingStudents ? (
                  <div className="flex justify-center py-4">
                    <div className="animate-spin h-6 w-6 border-4 border-primary border-t-transparent rounded-full"></div>
                  </div>
                ) : registeredStudents.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Registration Date</TableHead>
                        <TableHead>Attendance</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {registeredStudents.map((student) => (
                        <TableRow key={student.id}>
                          <TableCell>{student.first_name} {student.last_name}</TableCell>
                          <TableCell>{format(new Date(student.registration_date), 'MMM d, yyyy')}</TableCell>
                          <TableCell>
                            {student.attended === null ? (
                              <Badge variant="outline">Not recorded</Badge>
                            ) : student.attended ? (
                              <Badge variant="success">Present</Badge>
                            ) : (
                              <Badge variant="destructive">Absent</Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button 
                                    variant="destructive" 
                                    size="icon"
                                    className="h-5 w-5 p-0"
                                    onClick={() => handleOpenRemoveDialog(
                                      student.registration_id!, 
                                      `${student.first_name} ${student.last_name}`,
                                      student.id
                                    )}
                                    disabled={removingStudent === student.registration_id}
                                  >
                                    {removingStudent === student.registration_id ? (
                                      <div className="h-2 w-2 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                                    ) : (
                                      <Trash2 className="h-2 w-2" />
                                    )}
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>Remove student from event</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-muted-foreground">No students registered for this event yet.</p>
                )}
              </div>
            </div>
          </CardContent>
          <CardFooter>
            <Button onClick={handleGoBack}>Close</Button>
          </CardFooter>
        </Card>
        
        {/* Student Signup Dialog */}
        {showSignupDialog && event && currentInstance && (
          <StudentSignupDialog 
            open={showSignupDialog}
            onClose={handleCloseSignupDialog}
            eventId={event.id}
            eventInstanceId={currentInstance.id}
            gymId={event.gym_id}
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
