
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useOutletContext } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Plus } from 'lucide-react';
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
  const [showAddStaff, setShowAddStaff] = useState(false);
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    password: ''
  });
  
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
  
  // Mutation to create new staff
  const createStaffMutation = useMutation({
    mutationFn: async (staffData: { first_name: string; last_name: string; email: string; password: string; gym_id: string }) => {
      console.log('Creating staff with data:', { ...staffData, password: '[REDACTED]' });
      
      const { data, error } = await supabase.functions.invoke('create_staff_user', {
        body: {
          first_name: staffData.first_name,
          last_name: staffData.last_name,
          email: staffData.email,
          password: staffData.password,
          gym_id: staffData.gym_id
        }
      });

      if (error) {
        console.error('Edge function error:', error);
        throw error;
      }

      if (data?.error) {
        console.error('Staff creation error:', data.error);
        throw new Error(data.error);
      }

      return data;
    },
    onSuccess: (data) => {
      console.log('Staff created successfully:', data);
      queryClient.invalidateQueries({ queryKey: ['staff_members', gymId] });
      setShowAddStaff(false);
      setFormData({ first_name: '', last_name: '', email: '', password: '' });
      toast({
        title: 'Success',
        description: 'Staff member created successfully.',
      });
    },
    onError: (error) => {
      console.error('Error creating staff:', error);
      toast({
        title: 'Error',
        description: `Failed to create staff member: ${error.message}`,
        variant: 'destructive',
      });
    },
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

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleCreateStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gymId) {
      toast({
        title: 'Error',
        description: 'No gym ID found. Please refresh and try again.',
        variant: 'destructive',
      });
      return;
    }

    if (!formData.first_name || !formData.last_name || !formData.email || !formData.password) {
      toast({
        title: 'Error',
        description: 'All fields are required.',
        variant: 'destructive',
      });
      return;
    }

    if (formData.password.length < 6) {
      toast({
        title: 'Error',
        description: 'Password must be at least 6 characters.',
        variant: 'destructive',
      });
      return;
    }

    createStaffMutation.mutate({
      ...formData,
      gym_id: gymId
    });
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
        <Button onClick={() => setShowAddStaff(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Staff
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

      {/* Add Staff Modal */}
      <Dialog open={showAddStaff} onOpenChange={setShowAddStaff}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Staff Account</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateStaff}>
            <div className="space-y-4">
              <div>
                <Label htmlFor="first_name">First Name</Label>
                <Input
                  id="first_name"
                  name="first_name"
                  value={formData.first_name}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div>
                <Label htmlFor="last_name">Last Name</Label>
                <Input
                  id="last_name"
                  name="last_name"
                  value={formData.last_name}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div>
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  minLength={6}
                  required
                />
              </div>
            </div>
            <DialogFooter className="mt-4">
              <Button type="submit" disabled={createStaffMutation.isPending}>
                {createStaffMutation.isPending ? 'Creating...' : 'Create Staff'}
              </Button>
              <Button 
                variant="outline" 
                onClick={() => {
                  setShowAddStaff(false);
                  setFormData({ first_name: '', last_name: '', email: '', password: '' });
                }}
              >
                Cancel
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
