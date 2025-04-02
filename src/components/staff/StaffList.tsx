
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Skeleton } from '@/components/ui/skeleton';
import { PlusCircle, Pencil } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useAuth } from '@/contexts/AuthContext';

type Staff = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  role: string;
  hourly_rate: number;
  weekly_hours: number;
};

// Form schema
const staffSchema = z.object({
  id: z.string().optional(),
  first_name: z.string().min(1, "First name is required"),
  last_name: z.string().min(1, "Last name is required"),
  email: z.string().email("Invalid email address"),
  phone: z.string().optional(),
  role: z.string().min(1, "Role is required"),
  hourly_rate: z.coerce.number().positive("Hourly rate must be positive"),
  weekly_hours: z.coerce.number().positive("Weekly hours must be positive"),
});

export function StaffList() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [currentStaff, setCurrentStaff] = useState<Staff | null>(null);
  const { toast } = useToast();
  const { profile } = useAuth();
  
  console.log("Current profile in StaffList:", profile);
  
  // Form setup
  const form = useForm<z.infer<typeof staffSchema>>({
    resolver: zodResolver(staffSchema),
    defaultValues: {
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      role: '',
      hourly_rate: 0,
      weekly_hours: 0,
    },
  });
  
  // Staff query
  const { data: staff, isLoading, refetch: refetchStaff } = useQuery({
    queryKey: ['staff', profile?.gym_id],
    queryFn: async () => {
      console.log("Fetching staff with gym_id:", profile?.gym_id);
      
      // IMPORTANT: This component is using the 'staff' table, not the 'users' table with role='staff'
      const { data, error } = await supabase
        .from('staff')
        .select('*')
        .eq('gym_id', profile?.gym_id)  // Add gym_id filter
        .order('last_name');
      
      if (error) {
        console.error('Error fetching staff:', error);
        throw error;
      }
      
      console.log("Fetched staff data:", data);
      return data as Staff[];
    },
    enabled: !!profile,
  });
  
  // Open dialog to add a new staff member
  const handleAddStaff = () => {
    setCurrentStaff(null);
    form.reset({
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      role: '',
      hourly_rate: 15,
      weekly_hours: 40,
    });
    setIsDialogOpen(true);
  };
  
  // Open dialog to edit an existing staff member
  const handleEditStaff = (member: Staff) => {
    setCurrentStaff(member);
    form.reset({
      id: member.id,
      first_name: member.first_name,
      last_name: member.last_name,
      email: member.email,
      phone: member.phone || '',
      role: member.role,
      hourly_rate: member.hourly_rate,
      weekly_hours: member.weekly_hours,
    });
    setIsDialogOpen(true);
  };
  
  // Submit form handler
  const onSubmit = async (values: z.infer<typeof staffSchema>) => {
    try {
      if (currentStaff) {
        // Update existing staff
        const { error } = await supabase
          .from('staff')
          .update({
            first_name: values.first_name,
            last_name: values.last_name,
            email: values.email,
            phone: values.phone || null,
            role: values.role,
            hourly_rate: values.hourly_rate,
            weekly_hours: values.weekly_hours,
            gym_id: profile?.gym_id // Add gym_id to ensure it's set
          })
          .eq('id', currentStaff.id);
        
        if (error) throw error;
        
        toast({
          title: "Staff updated",
          description: `${values.first_name} ${values.last_name} has been updated.`,
        });
      } else {
        // Add new staff - ensure all required fields are provided
        const { error } = await supabase
          .from('staff')
          .insert({
            first_name: values.first_name,
            last_name: values.last_name,
            email: values.email,
            phone: values.phone || null,
            role: values.role,
            hourly_rate: values.hourly_rate,
            weekly_hours: values.weekly_hours,
            gym_id: profile?.gym_id // Add gym_id to ensure it's set
          });
        
        if (error) throw error;
        
        toast({
          title: "Staff added",
          description: `${values.first_name} ${values.last_name} has been added.`,
        });
      }
      
      // Close dialog and refetch data
      setIsDialogOpen(false);
      refetchStaff();
    } catch (error) {
      console.error('Error saving staff:', error);
      toast({
        title: "Error",
        description: "There was an error saving the staff member.",
        variant: "destructive",
      });
    }
  };
  
  // If data is loading, show skeletons
  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex justify-end mb-6">
          <Skeleton className="h-10 w-32" />
        </div>
        
        <Skeleton className="h-10 w-full" />
        {Array(5).fill(0).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end mb-6">
        <Button onClick={handleAddStaff} className="flex items-center gap-2">
          <PlusCircle className="h-4 w-4" />
          Add Staff Member
        </Button>
      </div>
      
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Role</TableHead>
              <TableHead className="text-right">Hourly Rate</TableHead>
              <TableHead className="text-right">Weekly Hours</TableHead>
              <TableHead className="w-[100px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {staff && staff.length > 0 ? (
              staff.map(member => (
                <TableRow key={member.id}>
                  <TableCell className="font-medium">
                    {member.first_name} {member.last_name}
                  </TableCell>
                  <TableCell>{member.email}</TableCell>
                  <TableCell>{member.phone || '-'}</TableCell>
                  <TableCell>{member.role}</TableCell>
                  <TableCell className="text-right">${member.hourly_rate.toFixed(2)}</TableCell>
                  <TableCell className="text-right">{member.weekly_hours}</TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleEditStaff(member)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-4">
                  No staff members found. Add your first staff member to get started.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      
      {/* Add/Edit Staff Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>
              {currentStaff ? 'Edit Staff Member' : 'Add Staff Member'}
            </DialogTitle>
            <DialogDescription>
              {currentStaff 
                ? 'Update the staff member information.' 
                : 'Fill in the details to add a new staff member.'}
            </DialogDescription>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="first_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>First Name</FormLabel>
                      <FormControl>
                        <Input placeholder="John" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="last_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Last Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Doe" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="john@example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone (optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="(123) 456-7890" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="role"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Role</FormLabel>
                    <FormControl>
                      <Input placeholder="Coach" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="hourly_rate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Hourly Rate ($)</FormLabel>
                      <FormControl>
                        <Input type="number" min="0" step="0.01" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="weekly_hours"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Weekly Hours</FormLabel>
                      <FormControl>
                        <Input type="number" min="0" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <DialogFooter>
                <Button type="submit">
                  {currentStaff ? 'Save Changes' : 'Add Staff Member'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
