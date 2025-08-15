import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, UserCheck, UserX, Clock } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface SubstituteRequest {
  id: string;
  class_id: string;
  staff_id: string;
  requested_substitute_id: string | null;
  notes: string | null;
  status: 'pending' | 'approved' | 'denied';
  created_at: string;
  gym_id: string;
  // Joined data
  classes: {
    name: string;
    date: string;
    start_time: string;
    end_time: string;
  };
  requesting_staff: {
    first_name: string;
    last_name: string;
  };
  requested_substitute: {
    first_name: string;
    last_name: string;
  } | null;
}

export function SubstituteRequestsManager() {
  const [actionRequest, setActionRequest] = useState<{
    request: SubstituteRequest;
    action: 'approved' | 'denied';
  } | null>(null);
  
  const { profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch substitute requests
  const { data: requests, isLoading } = useQuery({
    queryKey: ['substitute-requests', profile?.gym_id],
    queryFn: async (): Promise<SubstituteRequest[]> => {
      if (!profile?.gym_id) throw new Error('No gym ID found');

      // First, get the substitute requests
      const { data: requestsData, error: requestsError } = await supabase
        .from('substitute_requests')
        .select('*')
        .eq('gym_id', profile.gym_id)
        .order('created_at', { ascending: false });

      if (requestsError) throw requestsError;

      // Then, enrich each request with related data
      const enrichedRequests = await Promise.all(
        (requestsData || []).map(async (request) => {
          // Get class details
          const { data: classData } = await supabase
            .from('classes')
            .select('name, date, start_time, end_time')
            .eq('id', request.class_id)
            .single();

          // Get requesting staff details
          const { data: staffData } = await supabase
            .from('users')
            .select('first_name, last_name')
            .eq('id', request.staff_id)
            .single();

          // Get requested substitute details (if any)
          const { data: substituteData } = request.requested_substitute_id
            ? await supabase
                .from('users')
                .select('first_name, last_name')
                .eq('id', request.requested_substitute_id)
                .single()
            : { data: null };

          return {
            ...request,
            status: request.status as 'pending' | 'approved' | 'denied',
            classes: classData || { name: 'Unknown', date: '', start_time: '', end_time: '' },
            requesting_staff: staffData || { first_name: 'Unknown', last_name: '' },
            requested_substitute: substituteData || null,
          };
        })
      );

      return enrichedRequests;
    },
    enabled: !!profile?.gym_id,
  });

  // Mutation to update request status
  const updateStatusMutation = useMutation({
    mutationFn: async ({ requestId, status, classId, newInstructorId, classDate, startTime, endTime }: {
      requestId: string;
      status: 'approved' | 'denied';
      classId: string;
      newInstructorId?: string;
      classDate?: string;
      startTime?: string;
      endTime?: string;
    }) => {
      // Update request status
      const { error: requestError } = await supabase
        .from('substitute_requests')
        .update({ status })
        .eq('id', requestId);

      if (requestError) throw requestError;

      // If approved and there's a substitute, create a date-specific schedule entry
      if (status === 'approved' && newInstructorId && classDate && startTime && endTime) {
        // Get the day of week for the date (0=Sunday, 1=Monday, etc.)
        const dayOfWeek = new Date(classDate).getDay() + 1; // Adding 1 since DB uses 1=Sunday, 2=Monday, etc.
        
        // Check if there's already a staff schedule for this date and class
        const { data: existingSchedule } = await supabase
          .from('staff_schedules')
          .select('id')
          .eq('class_id', classId)
          .eq('date', classDate)
          .single();

        if (existingSchedule) {
          // Update existing schedule with the substitute
          const { error: updateError } = await supabase
            .from('staff_schedules')
            .update({ 
              staff_id: newInstructorId,
              start_time: startTime,
              end_time: endTime
            })
            .eq('id', existingSchedule.id);

          if (updateError) throw updateError;
        } else {
          // Create new schedule entry for the substitute
          const { error: insertError } = await supabase
            .from('staff_schedules')
            .insert({
              staff_id: newInstructorId,
              class_id: classId,
              date: classDate,
              start_time: startTime,
              end_time: endTime,
              day_of_week: dayOfWeek,
              start_date: classDate,
              gym_id: profile?.gym_id
            });

          if (insertError) throw insertError;
        }
      }
    },
    onSuccess: (_, variables) => {
      toast({
        title: variables.status === 'approved' ? 'Request Approved' : 'Request Denied',
        description: `Substitute request has been ${variables.status}.`,
      });
      queryClient.invalidateQueries({ queryKey: ['substitute-requests'] });
      queryClient.invalidateQueries({ queryKey: ['staff-schedule'] });
      setActionRequest(null);
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update request.',
        variant: 'destructive',
      });
    },
  });

  const handleAction = (request: SubstituteRequest, action: 'approved' | 'denied') => {
    setActionRequest({ request, action });
  };

  const confirmAction = () => {
    if (!actionRequest) return;

    const { request, action } = actionRequest;
    updateStatusMutation.mutate({
      requestId: request.id,
      status: action,
      classId: request.class_id,
      newInstructorId: action === 'approved' ? request.requested_substitute_id || undefined : undefined,
      classDate: request.classes.date,
      startTime: request.classes.start_time,
      endTime: request.classes.end_time,
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge variant="outline" className="bg-yellow-100 text-yellow-700">Pending</Badge>;
      case 'approved':
        return <Badge variant="outline" className="bg-green-100 text-green-700">Approved</Badge>;
      case 'denied':
        return <Badge variant="outline" className="bg-red-100 text-red-700">Denied</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserCheck className="h-5 w-5" />
            Class Substitute Requests
          </CardTitle>
          <CardDescription>
            Review and manage substitute requests from staff members
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              <span>Loading requests...</span>
            </div>
          ) : requests && requests.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Staff Member</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Date & Time</TableHead>
                  <TableHead>Requested Substitute</TableHead>
                  <TableHead>Notes</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((request) => (
                  <TableRow key={request.id}>
                    <TableCell>
                      {request.requesting_staff.first_name} {request.requesting_staff.last_name}
                    </TableCell>
                    <TableCell className="font-medium">
                      {request.classes.name}
                    </TableCell>
                    <TableCell>
                      <div>
                        <div>{format(new Date(request.classes.date), 'MMM d, yyyy')}</div>
                        <div className="text-sm text-muted-foreground">
                          {format(new Date(`2000-01-01T${request.classes.start_time}`), 'h:mm a')} - {' '}
                          {format(new Date(`2000-01-01T${request.classes.end_time}`), 'h:mm a')}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {request.requested_substitute ? (
                        `${request.requested_substitute.first_name} ${request.requested_substitute.last_name}`
                      ) : (
                        <span className="text-muted-foreground">No preference</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {request.notes ? (
                        <div className="max-w-md">
                          <p className="text-sm whitespace-pre-wrap break-words">
                            {request.notes}
                          </p>
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-sm">No notes</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(request.status)}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {format(new Date(request.created_at), 'MMM d')}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {format(new Date(request.created_at), 'h:mm a')}
                      </div>
                    </TableCell>
                    <TableCell>
                      {request.status === 'pending' ? (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-green-600 hover:text-green-700 hover:border-green-300"
                            onClick={() => handleAction(request, 'approved')}
                            disabled={updateStatusMutation.isPending}
                          >
                            <UserCheck className="h-4 w-4" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-red-600 hover:text-red-700 hover:border-red-300"
                            onClick={() => handleAction(request, 'denied')}
                            disabled={updateStatusMutation.isPending}
                          >
                            <UserX className="h-4 w-4" />
                            Deny
                          </Button>
                        </div>
                      ) : (
                        <span className="text-sm text-muted-foreground">
                          {request.status === 'approved' ? 'Approved' : 'Denied'}
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Clock className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>No substitute requests found.</p>
              <p className="text-sm">Requests will appear here when staff submit them.</p>
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={!!actionRequest} onOpenChange={() => setActionRequest(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
          <AlertDialogTitle>
            {actionRequest?.action === 'approved' ? 'Approve' : 'Deny'} Substitute Request
          </AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to {actionRequest?.action === 'approved' ? 'approve' : 'deny'} this substitute request for{' '}
            <strong>{actionRequest?.request.classes.name}</strong> on{' '}
            <strong>
              {actionRequest?.request.classes.date && 
                format(new Date(actionRequest.request.classes.date), 'MMM d, yyyy')
              }
            </strong>?
            {actionRequest?.action === 'approved' && actionRequest?.request.requested_substitute && (
              <span>
                {' '}This will temporarily assign {actionRequest.request.requested_substitute.first_name}{' '}
                {actionRequest.request.requested_substitute.last_name} as the instructor for this date only. The original class instructor will remain unchanged.
              </span>
            )}
          </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={updateStatusMutation.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmAction}
              disabled={updateStatusMutation.isPending}
              className={actionRequest?.action === 'denied' ? 'bg-destructive hover:bg-destructive/90' : ''}
            >
              {updateStatusMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Processing...
                </>
              ) : (
                actionRequest?.action === 'approved' ? 'Approve' : 'Deny'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}