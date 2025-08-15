import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2 } from 'lucide-react';

interface SubstituteRequestDialogProps {
  classItem: {
    id: string;
    name: string;
    date: string;
    start_time: string;
    end_time: string;
    gym_id: string;
  };
  isOpen: boolean;
  onClose: () => void;
}

export function SubstituteRequestDialog({ classItem, isOpen, onClose }: SubstituteRequestDialogProps) {
  const [selectedSubstituteId, setSelectedSubstituteId] = useState('');
  const [notes, setNotes] = useState('');
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch available staff members for substitution
  const { data: availableStaff, isLoading: staffLoading } = useQuery({
    queryKey: ['available-staff', profile?.gym_id],
    queryFn: async () => {
      if (!profile?.gym_id) throw new Error('No gym ID found');

      const { data, error } = await supabase
        .from('users')
        .select('id, first_name, last_name, email')
        .eq('gym_id', profile.gym_id)
        .eq('role', 'staff')
        .neq('id', user?.id); // Exclude current user

      if (error) throw error;
      return data;
    },
    enabled: !!profile?.gym_id && !!user?.id && isOpen,
  });

  // Mutation to create substitute request
  const createRequestMutation = useMutation({
    mutationFn: async () => {
      if (!user?.id || !profile?.gym_id) {
        throw new Error('User authentication error');
      }

      const { error } = await supabase
        .from('substitute_requests')
        .insert({
          class_id: classItem.id,
          staff_id: user.id,
          requested_substitute_id: selectedSubstituteId || null,
          notes: notes.trim() || null,
          gym_id: profile.gym_id,
          status: 'pending',
        });

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: 'Substitute Request Submitted',
        description: 'Your substitute request has been sent to admin for approval.',
      });
      queryClient.invalidateQueries({ queryKey: ['substitute-requests'] });
      handleClose();
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to submit substitute request.',
        variant: 'destructive',
      });
    },
  });

  const handleSubmit = () => {
    createRequestMutation.mutate();
  };

  const handleClose = () => {
    setSelectedSubstituteId('');
    setNotes('');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Request Substitute</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="space-y-2">
            <Label className="text-sm font-medium text-muted-foreground">Class Details</Label>
            <div className="p-3 bg-muted rounded-lg">
              <p className="font-medium">{classItem.name}</p>
              <p className="text-sm text-muted-foreground">
                {new Date(classItem.date).toLocaleDateString()} at{' '}
                {new Date(`2000-01-01T${classItem.start_time}`).toLocaleTimeString([], { 
                  hour: 'numeric', 
                  minute: '2-digit' 
                })} -{' '}
                {new Date(`2000-01-01T${classItem.end_time}`).toLocaleTimeString([], { 
                  hour: 'numeric', 
                  minute: '2-digit' 
                })}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="substitute">Preferred Substitute (Optional)</Label>
            {staffLoading ? (
              <div className="flex items-center gap-2 p-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm">Loading staff...</span>
              </div>
            ) : (
              <Select value={selectedSubstituteId} onValueChange={setSelectedSubstituteId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a substitute (optional)" />
                </SelectTrigger>
                <SelectContent>
                  {availableStaff?.map((staff) => (
                    <SelectItem key={staff.id} value={staff.id}>
                      {staff.first_name} {staff.last_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes (Optional)</Label>
            <Textarea
              id="notes"
              placeholder="Add any notes about this substitute request..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="min-h-[80px]"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={createRequestMutation.isPending}>
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={createRequestMutation.isPending}
          >
            {createRequestMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Submitting...
              </>
            ) : (
              'Submit Request'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}