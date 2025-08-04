
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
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
import { useAuth } from '@/contexts/AuthContext';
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
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [debugMode, setDebugMode] = useState(false);
  const [editingStaff, setEditingStaff] = useState<User | null>(null);
  
  console.log("Current profile in StaffList:", profile);
  
  // Query the users table for staff members
  const { data: staffMembers, isLoading, refetch } = useQuery({
    queryKey: ['staff_members', profile?.gym_id],
    queryFn: async (): Promise<User[]> => {
      if (!profile?.gym_id) {
        throw new Error('Gym ID not found');
      }
      
      console.log("Fetching staff from users table with gym_id:", profile.gym_id);
      
      // First try to fetch all users for debugging
      if (debugMode) {
        const { data: allUsers, error: allUsersError } = await supabase
          .from('users')
          .select('*');
        
        if (allUsersError) {
          console.error("Error fetching all users:", allUsersError);
        } else {
          console.log("All users in the database:", allUsers);
        }
      }
      
      // Now fetch only staff members with the correct gym_id
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('role', 'staff')  // Filter by staff role
        .eq('gym_id', profile.gym_id)  // Filter by the admin's gym_id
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
      return (data || []).map(item => ({
        id: item.id,
        first_name: item.first_name,
        last_name: item.last_name,
        email: item.email,
        role: item.role,
        gym_id: item.gym_id,
        created_at: item.created_at,
        hourly_rate: (item as any).hourly_rate || 0
      })) as User[];
    },
    enabled: !!profile?.gym_id,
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
      queryClient.invalidateQueries({ queryKey: ['staff_members', profile?.gym_id] });
      refetch();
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

  // Function to check RLS policies on the users table
  const handleCheckRLS = async () => {
    if (profile?.gym_id) {
      await checkRLSPolicy(supabase, 'users');
      toast({
        title: 'RLS Check Complete',
        description: 'Check the console for RLS policy test results.',
      });
    }
  };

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
      {debugMode && (
        <div className="mb-4 p-4 border rounded-md bg-muted">
          <div className="flex flex-col gap-2">
            <div>
              <p className="text-sm font-medium mb-2">Debugging Tools</p>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleCheckRLS}
                className="mr-2"
              >
                Check RLS Policies
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => refetch()}
              >
                Refetch Data
              </Button>
            </div>
            <div className="text-xs text-muted-foreground mt-2">
              <p>Admin ID: {profile?.id}</p>
              <p>Gym ID: {profile?.gym_id}</p>
              <p>Role: {profile?.role}</p>
            </div>
          </div>
        </div>
      )}
      
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-medium">Staff Directory</h3>
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={() => setDebugMode(!debugMode)}
        >
          {debugMode ? "Hide Debug" : "Debug"}
        </Button>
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
