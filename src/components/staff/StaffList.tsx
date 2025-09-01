
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useOutletContext } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { UserRole } from '@/types/supabase';
import { checkRLSPolicy, formatWage } from './StaffListUtils';

// Define the User type based on what we need from the users table
type User = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: UserRole;
  gym_id: string | null;
  created_at: string;
  hourly_rate: number;
};

export function StaffList() {
  const { toast } = useToast();
  const context = useOutletContext<{ gymId?: string }>();
  const gymId = context?.gymId;
  const queryClient = useQueryClient();
  const [editingStaff, setEditingStaff] = useState<User | null>(null);
  
  // Query the users table for staff members
  const { data: staffMembers, isLoading, refetch } = useQuery({
    queryKey: ['staff_members', gymId],
    queryFn: async (): Promise<User[]> => {
      if (!gymId) {
        throw new Error('Gym ID not found');
      }
      
      console.log("Fetching staff from users table with gym_id:", gymId);
      
      // Fetch only staff members with the correct gym_id
      const { data, error } = await supabase
        .from('users')
        .select('id, first_name, last_name, email, role, gym_id, created_at, hourly_rate')
        .eq('role', 'staff')
        .eq('gym_id', gymId)
        .order('last_name');
      
      if (error) {
        console.error('Error fetching staff members:', error);
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Failed to load staff members. Please try again later.',
        });
        throw error;
      }
      
      console.log("Fetched staff data:", data);
      return data || [];
    },
    enabled: !!gymId,
  });
  
  // Mutation to update staff wage
  const updateWageMutation = useMutation({
    mutationFn: async ({ staffId, newWage }: { staffId: string; newWage: number }) => {
      console.log('Updating wage for staff ID:', staffId, 'New wage:', newWage);
      
      const { data, error } = await supabase
        .from('users')
        .update({ hourly_rate: newWage })
        .eq('id', staffId)
        .select();
      
      if (error) {
        console.error('Supabase update error:', error);
        throw error;
      }
      
      console.log('Update successful, returned data:', data);
      return data;
    },
    onSuccess: (data) => {
      console.log('Mutation success, invalidating cache and refetching...');
      // Invalidate and refetch the staff members query
      queryClient.invalidateQueries({ queryKey: ['staff_members', gymId] });
      setEditingStaff(null);
      toast({
        title: 'Success',
        description: 'Staff wage updated successfully.',
      });
    },
    onError: (error) => {
      console.error('Error updating wage:', error);
      toast({
        title: 'Error',
        description: `Failed to update staff wage: ${error.message}`,
        variant: 'destructive',
      });
    },
  });


  const handleEditWage = (member: User) => {
    setEditingStaff(member);
  };

  const handleSaveWage = (updatedWage: number) => {
    if (editingStaff) {
      updateWageMutation.mutate({ staffId: editingStaff.id, newWage: updatedWage });
    }
  };
  
  // If data is loading, show skeletons
  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-full" />
        {Array(5).fill(0).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-medium">Staff Directory</h3>
      </div>

      <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Wage</TableHead>
                <TableHead>Created At</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {staffMembers && staffMembers.length > 0 ? (
                staffMembers.map(member => (
                  <TableRow key={member.id}>
                    <TableCell className="font-medium">
                      {member.first_name} {member.last_name}
                    </TableCell>
                    <TableCell>{member.email}</TableCell>
                    <TableCell>{member.role}</TableCell>
                    <TableCell>{formatWage(member.hourly_rate)}</TableCell>
                    <TableCell>{format(new Date(member.created_at), 'MMM d, yyyy')}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" onClick={() => handleEditWage(member)}>
                        Edit Wage
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-4">
                    No staff members found. Add staff members through the admin interface or contact your administrator.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
      </div>

      <Dialog open={!!editingStaff} onOpenChange={() => setEditingStaff(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Wage</DialogTitle>
          </DialogHeader>
          {editingStaff && (
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.target as HTMLFormElement);
              const hourlyRate = parseFloat(formData.get('hourly_rate') as string) || 0;
              
              // Validation for positive numbers
              if (hourlyRate < 0) {
                toast({
                  title: 'Error',
                  description: 'Wage must be positive.',
                  variant: 'destructive',
                });
                return;
              }
              
              handleSaveWage(hourlyRate);
            }}>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="staff_name">Staff Member</Label>
                  <Input
                    id="staff_name"
                    value={`${editingStaff.first_name} ${editingStaff.last_name}`}
                    disabled
                  />
                </div>
                <div>
                  <Label htmlFor="hourly_rate">Hourly Rate ($)</Label>
                  <Input
                    id="hourly_rate"
                    name="hourly_rate"
                    type="number"
                    defaultValue={editingStaff.hourly_rate}
                    min="0"
                    step="0.01"
                    required
                  />
                </div>
              </div>
              <DialogFooter className="mt-4">
                <Button type="submit" disabled={updateWageMutation.isPending}>
                  {updateWageMutation.isPending ? 'Saving...' : 'Save'}
                </Button>
                <Button variant="outline" onClick={() => setEditingStaff(null)}>
                  Cancel
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
