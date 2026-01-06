import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { getSupabase } from '@/lib/supabaseClient';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Camera, Pencil, Mail, Phone, DollarSign, Clock, Calendar } from 'lucide-react';
import { format } from 'date-fns';
import { StaffPhotoUploadDialog } from './StaffPhotoUploadDialog';

const supabase = getSupabase();

interface StaffMember {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: string;
  gym_id: string | null;
  created_at: string;
  hourly_rate: number;
  avatar_url?: string | null;
  phone_number?: string | null;
  weekly_hours?: number | null;
}

interface StaffDetailsDialogProps {
  staff: StaffMember | null;
  isOpen: boolean;
  onClose: () => void;
  gymId: string;
}

export function StaffDetailsDialog({ staff, isOpen, onClose, gymId }: StaffDetailsDialogProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [showPhotoDialog, setShowPhotoDialog] = useState(false);
  const [editedData, setEditedData] = useState({
    first_name: '',
    last_name: '',
    phone_number: '',
    hourly_rate: 0,
    weekly_hours: 0,
  });

  // Reset edit state when staff changes
  const handleOpen = (open: boolean) => {
    if (!open) {
      setIsEditing(false);
      onClose();
    }
  };

  const startEditing = () => {
    if (staff) {
      setEditedData({
        first_name: staff.first_name || '',
        last_name: staff.last_name || '',
        phone_number: staff.phone_number || '',
        hourly_rate: staff.hourly_rate || 0,
        weekly_hours: staff.weekly_hours || 0,
      });
      setIsEditing(true);
    }
  };

  const cancelEditing = () => {
    setIsEditing(false);
  };

  const updateStaffMutation = useMutation({
    mutationFn: async (data: typeof editedData) => {
      if (!staff) throw new Error('No staff selected');

      const { error } = await supabase
        .from('users')
        .update({
          first_name: data.first_name,
          last_name: data.last_name,
          phone_number: data.phone_number || null,
          hourly_rate: data.hourly_rate,
          weekly_hours: data.weekly_hours || null,
        })
        .eq('id', staff.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff_members', gymId] });
      setIsEditing(false);
      toast({
        title: 'Success',
        description: 'Staff details updated successfully.',
      });
    },
    onError: (error) => {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: `Failed to update staff details: ${error.message}`,
      });
    },
  });

  const handleSave = () => {
    if (!editedData.first_name || !editedData.last_name) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'First name and last name are required.',
      });
      return;
    }
    updateStaffMutation.mutate(editedData);
  };

  const handlePhotoUpdated = () => {
    queryClient.invalidateQueries({ queryKey: ['staff_members', gymId] });
  };

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`.toUpperCase();
  };

  if (!staff) return null;

  return (
    <>
      <Dialog open={isOpen} onOpenChange={handleOpen}>
        <DialogContent className="sm:max-w-[500px] max-h-[90vh]">
          <DialogHeader className="flex flex-row items-start justify-between">
            <DialogTitle>Staff Details</DialogTitle>
            {!isEditing && (
              <Button variant="ghost" size="sm" onClick={startEditing}>
                <Pencil className="h-4 w-4 mr-1" />
                Edit
              </Button>
            )}
          </DialogHeader>

          <ScrollArea className="max-h-[60vh] pr-4">
            <div className="space-y-6">
              {/* Avatar Section */}
              <div className="flex flex-col items-center gap-3">
                <div className="relative group">
                  <Avatar className="h-24 w-24">
                    <AvatarImage src={staff.avatar_url || undefined} alt={`${staff.first_name} ${staff.last_name}`} />
                    <AvatarFallback className="text-2xl bg-primary/10 text-primary">
                      {getInitials(staff.first_name, staff.last_name)}
                    </AvatarFallback>
                  </Avatar>
                  <button
                    onClick={() => setShowPhotoDialog(true)}
                    className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                  >
                    <Camera className="h-6 w-6 text-white" />
                  </button>
                </div>
                <div className="text-center">
                  <h3 className="text-lg font-semibold">
                    {staff.first_name} {staff.last_name}
                  </h3>
                  <Badge variant="secondary" className="mt-1">
                    {staff.role}
                  </Badge>
                </div>
              </div>

              <Separator />

              {/* Personal Information */}
              <div className="space-y-4">
                <h4 className="text-sm font-medium text-muted-foreground">Personal Information</h4>
                
                {isEditing ? (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="first_name">First Name</Label>
                      <Input
                        id="first_name"
                        value={editedData.first_name}
                        onChange={(e) => setEditedData(prev => ({ ...prev, first_name: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="last_name">Last Name</Label>
                      <Input
                        id="last_name"
                        value={editedData.last_name}
                        onChange={(e) => setEditedData(prev => ({ ...prev, last_name: e.target.value }))}
                        required
                      />
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">First Name</p>
                      <p className="font-medium">{staff.first_name}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Last Name</p>
                      <p className="font-medium">{staff.last_name}</p>
                    </div>
                  </div>
                )}
              </div>

              <Separator />

              {/* Contact Information */}
              <div className="space-y-4">
                <h4 className="text-sm font-medium text-muted-foreground">Contact Information</h4>
                
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm text-muted-foreground">Email</p>
                      <p className="font-medium">{staff.email}</p>
                    </div>
                  </div>

                  {isEditing ? (
                    <div className="flex items-start gap-3">
                      <Phone className="h-4 w-4 text-muted-foreground mt-8" />
                      <div className="flex-1 space-y-2">
                        <Label htmlFor="phone_number">Phone Number</Label>
                        <Input
                          id="phone_number"
                          value={editedData.phone_number}
                          onChange={(e) => setEditedData(prev => ({ ...prev, phone_number: e.target.value }))}
                          placeholder="Enter phone number"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-sm text-muted-foreground">Phone</p>
                        <p className="font-medium">{staff.phone_number || 'Not provided'}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <Separator />

              {/* Employment Details */}
              <div className="space-y-4">
                <h4 className="text-sm font-medium text-muted-foreground">Employment Details</h4>
                
                <div className="space-y-3">
                  {isEditing ? (
                    <>
                      <div className="flex items-start gap-3">
                        <DollarSign className="h-4 w-4 text-muted-foreground mt-8" />
                        <div className="flex-1 space-y-2">
                          <Label htmlFor="hourly_rate">Hourly Rate ($)</Label>
                          <Input
                            id="hourly_rate"
                            type="number"
                            min="0"
                            step="0.01"
                            value={editedData.hourly_rate}
                            onChange={(e) => setEditedData(prev => ({ ...prev, hourly_rate: parseFloat(e.target.value) || 0 }))}
                          />
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <Clock className="h-4 w-4 text-muted-foreground mt-8" />
                        <div className="flex-1 space-y-2">
                          <Label htmlFor="weekly_hours">Weekly Hours</Label>
                          <Input
                            id="weekly_hours"
                            type="number"
                            min="0"
                            step="0.5"
                            value={editedData.weekly_hours}
                            onChange={(e) => setEditedData(prev => ({ ...prev, weekly_hours: parseFloat(e.target.value) || 0 }))}
                          />
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center gap-3">
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-sm text-muted-foreground">Hourly Rate</p>
                          <p className="font-medium">${staff.hourly_rate?.toFixed(2) || '0.00'}/hr</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-sm text-muted-foreground">Weekly Hours</p>
                          <p className="font-medium">{staff.weekly_hours || 'Not set'} hrs/week</p>
                        </div>
                      </div>
                    </>
                  )}

                  <div className="flex items-center gap-3">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm text-muted-foreground">Member Since</p>
                      <p className="font-medium">{format(new Date(staff.created_at), 'MMMM d, yyyy')}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </ScrollArea>

          {isEditing && (
            <DialogFooter className="gap-2 sm:gap-0">
              <Button variant="outline" onClick={cancelEditing}>
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={updateStaffMutation.isPending}>
                {updateStaffMutation.isPending ? 'Saving...' : 'Save Changes'}
              </Button>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>

      <StaffPhotoUploadDialog
        open={showPhotoDialog}
        onOpenChange={setShowPhotoDialog}
        staffId={staff.id}
        staffName={`${staff.first_name} ${staff.last_name}`}
        currentAvatarUrl={staff.avatar_url}
        onPhotoUpdated={handlePhotoUpdated}
      />
    </>
  );
}
