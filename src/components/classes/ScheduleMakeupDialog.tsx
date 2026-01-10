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
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, User, AlertCircle } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { Class } from '@/types/Class';

interface MakeupCredit {
  id: string;
  student_id: string;
  original_class_id: string;
  original_date: string;
  expires_at: string;
  status: string;
  students?: {
    first_name: string;
    last_name: string;
  };
  original_class?: {
    name: string;
  };
}

interface ScheduleMakeupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  makeupCredit: MakeupCredit | null;
}

export function ScheduleMakeupDialog({ open, onOpenChange, makeupCredit }: ScheduleMakeupDialogProps) {
  const { profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const gymId = profile?.gym_id;

  const [selectedClass, setSelectedClass] = useState<string>('');
  const [makeupDate, setMakeupDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [notes, setNotes] = useState('');

  // Fetch all classes for selection
  const { data: classes } = useQuery({
    queryKey: ['classes', gymId],
    queryFn: async () => {
      if (!gymId) return [];
      const { data, error } = await supabase
        .from('classes')
        .select('*')
        .eq('gym_id', gymId)
        .order('name');
      if (error) throw error;
      return data as Class[];
    },
    enabled: !!gymId
  });

  const scheduleMakeupMutation = useMutation({
    mutationFn: async () => {
      if (!makeupCredit) throw new Error('No makeup credit selected');
      
      const { error } = await supabase
        .from('makeup_classes')
        .update({
          makeup_class_id: selectedClass,
          makeup_date: makeupDate,
          status: 'scheduled',
          notes,
        })
        .eq('id', makeupCredit.id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['makeup-classes'] });
      toast({
        title: 'Makeup scheduled',
        description: 'The makeup class has been scheduled.',
      });
      onOpenChange(false);
      resetForm();
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to schedule makeup class.',
        variant: 'destructive',
      });
    },
  });

  const resetForm = () => {
    setSelectedClass('');
    setMakeupDate(format(new Date(), 'yyyy-MM-dd'));
    setNotes('');
  };

  const handleSchedule = () => {
    if (!selectedClass) {
      toast({
        title: 'Select a class',
        description: 'Please select a class for the makeup.',
        variant: 'destructive',
      });
      return;
    }
    scheduleMakeupMutation.mutate();
  };

  if (!makeupCredit) return null;

  const studentName = makeupCredit.students 
    ? `${makeupCredit.students.first_name} ${makeupCredit.students.last_name}`
    : 'Unknown Student';

  const originalClassName = makeupCredit.original_class?.name || 'Unknown Class';
  const expiresAt = makeupCredit.expires_at ? new Date(makeupCredit.expires_at) : null;
  const isExpiringSoon = expiresAt && (expiresAt.getTime() - Date.now()) < 7 * 24 * 60 * 60 * 1000;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Schedule Makeup Class
          </DialogTitle>
          <DialogDescription>
            Schedule a makeup class for a missed session.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Student Info */}
          <div className="rounded-lg border p-4 space-y-3">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium">{studentName}</span>
            </div>
            <div className="text-sm text-muted-foreground">
              <span className="font-medium">Missed Class:</span> {originalClassName}
            </div>
            <div className="text-sm text-muted-foreground">
              <span className="font-medium">Missed Date:</span> {format(new Date(makeupCredit.original_date), 'MMM d, yyyy')}
            </div>
            {expiresAt && (
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">
                  Expires: {format(expiresAt, 'MMM d, yyyy')}
                </span>
                {isExpiringSoon && (
                  <Badge variant="destructive" className="text-xs">
                    <AlertCircle className="h-3 w-3 mr-1" />
                    Expiring Soon
                  </Badge>
                )}
              </div>
            )}
          </div>

          {/* Class Selection */}
          <div className="space-y-2">
            <Label>Select Makeup Class</Label>
            <Select value={selectedClass} onValueChange={setSelectedClass}>
              <SelectTrigger>
                <SelectValue placeholder="Choose a class..." />
              </SelectTrigger>
              <SelectContent>
                {classes?.map((cls) => (
                  <SelectItem key={cls.id} value={cls.id}>
                    {cls.name || cls.title} ({format(parseISO(`2023-01-01T${cls.start_time}`), 'h:mm a')})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Date Selection */}
          <div className="space-y-2">
            <Label>Makeup Date</Label>
            <Input
              type="date"
              value={makeupDate}
              onChange={(e) => setMakeupDate(e.target.value)}
              min={format(new Date(), 'yyyy-MM-dd')}
              max={expiresAt ? format(expiresAt, 'yyyy-MM-dd') : undefined}
            />
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label>Notes (Optional)</Label>
            <Textarea
              placeholder="Add any notes about this makeup..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSchedule} disabled={scheduleMakeupMutation.isPending}>
            {scheduleMakeupMutation.isPending ? 'Scheduling...' : 'Schedule Makeup'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
