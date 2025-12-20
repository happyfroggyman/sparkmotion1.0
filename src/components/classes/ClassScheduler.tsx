import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabaseClient';
import { format } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import { Database } from '@/integrations/supabase/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Search, Trash2, Users, Plus } from 'lucide-react';
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Checkbox } from '@/components/ui/checkbox';
import { Class, parsePaymentPlans } from '@/types/Class';
import { PaymentPlan } from '@/types/PaymentPlan';
import { PaymentPlanForm } from './PaymentPlanForm';
import { Link, useNavigate } from 'react-router-dom';

type ClassType = Database['public']['Tables']['class_types']['Row'];
type User = Database['public']['Tables']['users']['Row'];

export function ClassScheduler() {
  const [addClassDialogOpen, setAddClassDialogOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [newClassTypeDialogOpen, setNewClassTypeDialogOpen] = useState(false);
  const [newClassTypeName, setNewClassTypeName] = useState('');
  const [newInstructorDialogOpen, setNewInstructorDialogOpen] = useState(false);
  const [newInstructorForm, setNewInstructorForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    password: ''
  });
  const [classForm, setClassForm] = useState({
    gym_id: '',
    name: '',
    date: format(new Date(), 'yyyy-MM-dd'),
    start_time: '09:00',
    end_time: '10:00',
    instructor: '',
    max_students: '10',
    class_type_id: '',
    id: '',
    is_recurring: true,
    day_of_week: undefined as string | undefined,
    min_age: '',
    max_age: '',
    price: '0.00',
    registration_fee_required: false,
    registration_fee: '0.00',
    registration_fee_description: '',
    gender: 'coed' as 'boys' | 'girls' | 'coed',
    payment_plans: [] as PaymentPlan[]
  });

  // New state for search functionality - moved to the top
  const [searchTerm, setSearchTerm] = useState('');
  const [deleteLoading, setDeleteLoading] = useState<string | null>(null);
  const [classToDelete, setClassToDelete] = useState<string | null>(null);

  const { profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // Query for staff users - moved before any references
  const { data: staffUsers, isLoading: staffLoading } = useQuery({
    queryKey: ['staff-users', profile?.gym_id],
    queryFn: async () => {
      if (!profile?.gym_id) {
        throw new Error('Gym ID not found');
      }

      const { data, error } = await supabase
        .from('users')
        .select('id, first_name, last_name')
        .eq('gym_id', profile.gym_id)
        .eq('role', 'staff')
        .order('last_name') as { data: User[] | null; error: any };

      if (error) {
        console.error('Error fetching staff users:', error);
        throw error;
      }

      return (data || []).map(user => ({
        id: user.id,
        fullName: `${user.first_name} ${user.last_name}`
      }));
    },
    enabled: !!profile?.gym_id,
  });

  // Query for classes - moved before any references
  const { data: classes, isLoading: classesLoading } = useQuery({
    queryKey: ['classes', profile?.gym_id],
    queryFn: async () => {
      if (!profile?.gym_id) {
        throw new Error('Gym ID not found');
      }

      const { data, error } = await supabase
        .from('classes')
        .select('*')
        .eq('gym_id', profile.gym_id) as { data: Class[] | null; error: any };

      if (error) {
        console.error('Error fetching classes:', error);
        throw error;
      }

      return data as Class[];
    },
    enabled: !!profile?.gym_id,
  });

  // Define getInstructorDisplayName after staffUsers query and before filteredClasses
  const getInstructorDisplayName = (instructor: string): string => {
    if (!instructor) return 'Unknown';
    
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(instructor);
    
    if (isUuid && staffUsers) {
      const matchingStaff = staffUsers.find(staff => staff.id === instructor);
      return matchingStaff ? matchingStaff.fullName : instructor;
    }
    
    return instructor;
  };

  // New function to handle search input changes
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    console.log('Search term updated:', e.target.value);
  };

  // Filter classes based on search term - moved after staffUsers and getInstructorDisplayName
  const filteredClasses = React.useMemo(() => {
    // Only filter classes if they exist and staffUsers is loaded (not in loading state)
    if (classesLoading || staffLoading || !classes) {
      return [];
    }

    if (!searchTerm.trim()) {
      return classes;
    }

    const searchTermLower = searchTerm.toLowerCase();
    
    return classes.filter(cls => {
      // Safe handling of instructor name
      let instructorName = '';
      try {
        if (cls.instructor) {
          instructorName = getInstructorDisplayName(cls.instructor).toLowerCase();
        }
      } catch (error) {
        console.error('Error getting instructor name:', error);
      }
      
      return (
        cls.name.toLowerCase().includes(searchTermLower) ||
        instructorName.includes(searchTermLower) ||
        (cls.is_recurring && cls.day_of_week?.toLowerCase().includes(searchTermLower)) ||
        (!cls.is_recurring && cls.date && cls.date.includes(searchTermLower))
      );
    });
  }, [classes, searchTerm, staffUsers, classesLoading, staffLoading]);

  // Query for class types
  const { data: classTypes, isLoading: classTypesLoading } = useQuery({
    queryKey: ['class-types', profile?.gym_id],
    queryFn: async () => {
      if (!profile?.gym_id) {
        throw new Error('Gym ID not found');
      }

      const { data, error } = await supabase
        .from('class_types')
        .select('*')
        .eq('gym_id', profile.gym_id) as { data: ClassType[] | null; error: any };

      if (error) {
        console.error('Error fetching class types:', error);
        throw error;
      }

      return data as ClassType[];
    },
    enabled: !!profile?.gym_id,
  });

  // Mutation for adding new class type
  const addClassTypeMutation = useMutation({
    mutationFn: async (name: string) => {
      if (!profile?.gym_id) throw new Error('No gym ID found');

      const { data, error } = await supabase
        .from('class_types')
        .insert([{ name, gym_id: profile.gym_id }])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (newClassType) => {
      toast({
        title: 'Success',
        description: 'Class type created successfully',
      });
      setNewClassTypeName('');
      setNewClassTypeDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ['class-types'] });
      // Auto-select the newly created class type
      setClassForm(prev => ({ ...prev, class_type_id: newClassType.id }));
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create class type',
        variant: 'destructive',
      });
    },
  });

  // Mutation for adding new instructor (staff user)
  const addInstructorMutation = useMutation({
    mutationFn: async (instructorData: { first_name: string; last_name: string; email: string; password: string }) => {
      if (!profile?.gym_id) throw new Error('No gym ID found');

      const { data, error } = await supabase.functions.invoke('create_staff_user', {
        body: {
          first_name: instructorData.first_name,
          last_name: instructorData.last_name,
          email: instructorData.email,
          password: instructorData.password,
          gym_id: profile.gym_id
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
      toast({
        title: 'Success',
        description: 'Instructor created successfully',
      });
      setNewInstructorForm({ first_name: '', last_name: '', email: '', password: '' });
      setNewInstructorDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ['staff-users'] });
      // Auto-select the newly created instructor
      if (data?.user?.id) {
        setClassForm(prev => ({ ...prev, instructor: data.user.id }));
      }
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create instructor',
        variant: 'destructive',
      });
    },
  });

  useEffect(() => {
    if (profile?.gym_id) {
      setClassForm(prev => ({ ...prev, gym_id: profile.gym_id }));
    }
  }, [profile]);

  useEffect(() => {
    if (classTypes && classTypes.length > 0 && !classForm.class_type_id) {
      setClassForm(prev => ({ ...prev, class_type_id: classTypes[0].id }));
    }
  }, [classTypes, classForm.class_type_id]);

  const addClassMutation = useMutation({
    mutationFn: async (classData: Omit<Class, 'id' | 'created_at'>) => {
      console.log('Adding class with data:', classData);
      const { data, error } = await supabase
        .from('classes')
        .insert({
          ...classData,
          max_students: parseInt(classData.max_students as unknown as string),
          min_age: classData.min_age ? parseInt(classData.min_age as unknown as string) : null,
          max_age: classData.max_age ? parseInt(classData.max_age as unknown as string) : null,
          price: parseFloat(classData.price as unknown as string) || 0.0
        } as any)
        .select()
        .single() as { data: Class | null; error: any };

      if (error) {
        console.error('Error adding class:', error);
        throw error;
      }

      console.log('Class added successfully:', data);
      return data as Class;
    },
    onSuccess: () => {
      toast({
        title: "Class Added",
        description: `Class "${classForm.name}" has been added successfully.`,
      });
      setAddClassDialogOpen(false);
      resetForm();
      queryClient.invalidateQueries({ queryKey: ['classes'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || 'Failed to add class. Please try again.',
        variant: "destructive",
      });
    },
  });

  const updateClassMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Class> }) => {
      console.log('Updating class with data:', data);
      const { error } = await supabase
        .from('classes')
        .update({
          ...data,
          max_students: parseInt(data.max_students as unknown as string),
          min_age: data.min_age ? parseInt(data.min_age as unknown as string) : null,
          max_age: data.max_age ? parseInt(data.max_age as unknown as string) : null,
          price: data.price ? parseFloat(data.price as unknown as string) : null
        } as any)
        .eq('id', id) as { data: null; error: any };

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Class Updated",
        description: `Class "${classForm.name}" has been updated successfully.`,
      });
      setAddClassDialogOpen(false);
      resetForm();
      queryClient.invalidateQueries({ queryKey: ['classes'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || 'Failed to update class. Please try again.',
        variant: "destructive",
      });
    },
  });

  const deleteClassMutation = useMutation({
    mutationFn: async (classId: string) => {
      const { data: enrollments, error: checkError } = await supabase
        .from('enrollments')
        .select('id')
        .eq('class_id', classId)
        .limit(1) as { data: any[] | null; error: any };

      if (checkError) throw new Error('Failed to check enrollments');

      if (enrollments && enrollments.length > 0) {
        throw new Error('Cannot delete class with existing enrollments');
      }

      const { error } = await supabase
        .from('classes')
        .delete()
        .eq('id', classId) as { data: null; error: any };

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Class Deleted",
        description: "Class has been deleted successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['classes'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleEditClass = (cls: Class) => {
    setIsEditing(true);
    
    let instructorId = '';
    if (cls.instructor) {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cls.instructor);
      
      if (isUuid) {
        const matchingStaff = staffUsers?.find(staff => staff.id === cls.instructor);
        instructorId = matchingStaff?.id || '';
      } else {
        const matchingStaff = staffUsers?.find(staff => staff.fullName === cls.instructor);
        instructorId = matchingStaff?.id || '';
      }
    }
    
    setClassForm({
      gym_id: cls.gym_id,
      name: cls.name,
      date: cls.date,
      start_time: cls.start_time,
      end_time: cls.end_time,
      instructor: instructorId,
      max_students: cls.max_students.toString(),
      class_type_id: cls.class_type_id || '',
      id: cls.id,
      is_recurring: cls.is_recurring,
      day_of_week: cls.day_of_week,
      min_age: cls.min_age?.toString() || '',
      max_age: cls.max_age?.toString() || '',
      price: cls.price?.toString() || '0.00',
      registration_fee_required: cls.registration_fee_required || false,
      registration_fee: cls.registration_fee?.toString() || '0.00',
      registration_fee_description: cls.registration_fee_description || '',
      gender: cls.gender || 'coed',
      payment_plans: parsePaymentPlans(cls.payment_plans)
    });
    setAddClassDialogOpen(true);
  };

  const resetForm = () => {
    setIsEditing(false);
    setClassForm({
      gym_id: profile?.gym_id || '',
      name: '',
      date: format(new Date(), 'yyyy-MM-dd'),
      start_time: '09:00',
      end_time: '10:00',
      instructor: '',
      max_students: '10',
      class_type_id: classTypes && classTypes.length > 0 ? classTypes[0].id : '',
      id: '',
      is_recurring: true,
      day_of_week: undefined,
      min_age: '',
      max_age: '',
      price: '0.00',
      registration_fee_required: false,
      registration_fee: '0.00',
      registration_fee_description: '',
      gender: 'coed',
      payment_plans: []
    });
  };

  // Validation function for class form
  const validateClassForm = () => {
    const errors: string[] = [];

    // Check required fields
    if (!classForm.class_type_id || classForm.class_type_id === 'create_new') {
      errors.push('Please select a class type');
    }

    if (!classForm.name || !classForm.name.trim()) {
      errors.push('Please enter a class name');
    }

    if (!classForm.date) {
      errors.push('Please select a date');
    }

    if (!classForm.start_time) {
      errors.push('Please select a start time');
    }

    if (!classForm.end_time) {
      errors.push('Please select an end time');
    }

    // Validate time order
    if (classForm.start_time && classForm.end_time && classForm.start_time >= classForm.end_time) {
      errors.push('End time must be after start time');
    }

    // Validate max students
    const maxStudents = parseInt(classForm.max_students);
    if (!classForm.max_students || isNaN(maxStudents) || maxStudents < 1) {
      errors.push('Please enter a valid number of max students (must be greater than 0)');
    }

    // Validate instructor selection (if instructor is required)
    if (!classForm.instructor || classForm.instructor === 'create_new') {
      errors.push('Please select an instructor');
    }

    // Validate age range
    const minAge = classForm.min_age ? parseInt(classForm.min_age) : null;
    const maxAge = classForm.max_age ? parseInt(classForm.max_age) : null;
    
    if (minAge !== null && maxAge !== null && minAge > maxAge) {
      errors.push('Minimum age cannot be greater than maximum age');
    }

    // Validate price
    const price = parseFloat(classForm.price);
    if (isNaN(price) || price < 0) {
      errors.push('Please enter a valid price (must be 0 or greater)');
    }

    return errors;
  };

  const handleAddClass = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate form before submission
    const validationErrors = validateClassForm();
    if (validationErrors.length > 0) {
      // Show the first validation error
      toast({
        title: "Missing Required Field",
        description: validationErrors[0],
        variant: "destructive",
      });
      return;
    }
    
    let dayOfWeek = null;
    if (classForm.is_recurring) {
      const date = new Date(classForm.date);
      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      dayOfWeek = days[date.getDay()];
    }

    // Auto-generate complete payment plan set if price > 0 and no plans exist
    let paymentPlans = classForm.payment_plans;
    const price = parseFloat(classForm.price);
    
    if (paymentPlans.length === 0 && price > 0) {
      paymentPlans = [
        {
          id: crypto.randomUUID(),
          frequency: 'monthly',
          price: price,
          is_default: true
        },
        {
          id: crypto.randomUUID(),
          frequency: 'bi-monthly',
          price: Math.round(price * 2 * 0.95 * 100) / 100,
          discount_percentage: 5
        },
        {
          id: crypto.randomUUID(),
          frequency: '6_months',
          price: Math.round(price * 6 * 0.90 * 100) / 100,
          discount_percentage: 10
        },
        {
          id: crypto.randomUUID(),
          frequency: 'yearly',
          price: Math.round(price * 12 * 0.80 * 100) / 100,
          discount_percentage: 20
        }
      ];
    }

    const classData = {
      gym_id: profile?.gym_id,
      name: classForm.name,
      date: classForm.date,
      start_time: classForm.start_time,
      end_time: classForm.end_time,
      instructor: classForm.instructor,
      max_students: parseInt(classForm.max_students),
      class_type_id: classForm.class_type_id,
      is_recurring: classForm.is_recurring,
      day_of_week: dayOfWeek,
      min_age: classForm.min_age ? parseInt(classForm.min_age) : undefined,
      max_age: classForm.max_age ? parseInt(classForm.max_age) : undefined,
      price: price,
      registration_fee_required: classForm.registration_fee_required,
      registration_fee: classForm.registration_fee_required ? parseFloat(classForm.registration_fee) : null,
      registration_fee_description: classForm.registration_fee_required ? classForm.registration_fee_description : null,
      gender: classForm.gender,
      payment_plans: paymentPlans
    };

    console.log('Submitting class form with data:', classData);

    if (isEditing) {
      updateClassMutation.mutate({ id: classForm.id!, data: classData });
    } else {
      addClassMutation.mutate(classData);
    }
  };

  const handleDeleteClick = (classId: string) => {
    setClassToDelete(classId);
  };

  const handleConfirmDelete = () => {
    if (classToDelete) {
      deleteClassMutation.mutate(classToDelete);
      setClassToDelete(null);
    }
  };

  // New function to navigate to class students page
  const handleViewStudents = (classId: string) => {
    navigate(`/classes/${classId}/students`);
  };

  // Handle creating new class type
  const handleCreateNewClassType = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassTypeName.trim()) return;
    addClassTypeMutation.mutate(newClassTypeName.trim());
  };

  // Handle creating new instructor
  const handleCreateNewInstructor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newInstructorForm.first_name.trim() || !newInstructorForm.last_name.trim() || !newInstructorForm.email.trim() || !newInstructorForm.password.trim()) {
      toast({
        title: 'Error',
        description: 'All fields are required',
        variant: 'destructive',
      });
      return;
    }

    if (newInstructorForm.password.length < 6) {
      toast({
        title: 'Error',
        description: 'Password must be at least 6 characters',
        variant: 'destructive',
      });
      return;
    }

    addInstructorMutation.mutate(newInstructorForm);
  };

  // Handle input changes for new instructor form
  const handleInstructorInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewInstructorForm(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  // Handle class type selection change
  const handleClassTypeChange = (value: string) => {
    if (value === 'create_new') {
      setNewClassTypeDialogOpen(true);
    } else {
      setClassForm({ ...classForm, class_type_id: value });
    }
  };

  // Handle instructor selection change
  const handleInstructorChange = (value: string) => {
    if (value === 'create_new') {
      setNewInstructorDialogOpen(true);
    } else {
      setClassForm({ ...classForm, instructor: value });
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Class Scheduler</CardTitle>
          <CardDescription>Schedule and manage classes for your gym</CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={() => setAddClassDialogOpen(true)}>
            Add Class
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <CardTitle>Scheduled Classes</CardTitle>
              <CardDescription>View and manage your scheduled classes</CardDescription>
            </div>
            
            {/* Search input */}
            <div className="relative w-full sm:w-64">
              <Input
                placeholder="Search classes..."
                value={searchTerm}
                onChange={handleSearchChange}
                startIcon={<Search className="h-4 w-4" />}
                className="pr-8"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[400px]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Instructor</TableHead>
                  <TableHead>Age Range</TableHead>
                  <TableHead>Max Students</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {classesLoading || staffLoading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8">
                      <div className="flex justify-center items-center">
                        <Loader2 className="h-6 w-6 text-primary animate-spin mr-2" />
                        <span>Loading classes...</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : filteredClasses && filteredClasses.length > 0 ? (
                  filteredClasses.map(cls => (
                    <TableRow key={cls.id} className="cursor-pointer hover:bg-muted/50">
                      <TableCell onClick={() => handleViewStudents(cls.id)}>
                        <div className="font-medium">{cls.name}</div>
                      </TableCell>
                      <TableCell onClick={() => handleViewStudents(cls.id)}>
                        {cls.is_recurring ? `Every ${cls.day_of_week}` : format(new Date(cls.date), 'MMM d, yyyy')}
                      </TableCell>
                      <TableCell onClick={() => handleViewStudents(cls.id)}>
                        {`${cls.start_time?.substring(0, 5)} - ${cls.end_time?.substring(0, 5)}`}
                      </TableCell>
                      <TableCell onClick={() => handleViewStudents(cls.id)}>
                        {getInstructorDisplayName(cls.instructor)}
                      </TableCell>
                      <TableCell onClick={() => handleViewStudents(cls.id)}>
                        {cls.min_age && cls.max_age ? `${cls.min_age}-${cls.max_age} years` : 
                         cls.min_age ? `${cls.min_age}+ years` :
                         cls.max_age ? `Under ${cls.max_age} years` : 
                         'All ages'}
                      </TableCell>
                      <TableCell onClick={() => handleViewStudents(cls.id)}>
                        {cls.max_students}
                      </TableCell>
                      <TableCell onClick={() => handleViewStudents(cls.id)}>
                        {cls.price ? `$${cls.price.toFixed(2)}` : 'Free'}
                      </TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleViewStudents(cls.id)}
                          >
                            <Users className="h-4 w-4 mr-1" /> 
                            Students
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => handleEditClass(cls)}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="ghost" 
                            size="sm"
                            disabled={deleteLoading === cls.id}
                            onClick={() => handleDeleteClick(cls.id)}
                          >
                            {deleteLoading === cls.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4 text-destructive" />
                            )}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8">
                      {searchTerm ? (
                        <div className="text-muted-foreground">
                          No classes found matching "{searchTerm}". Try a different search term.
                        </div>
                      ) : (
                        <div className="text-muted-foreground">
                          No classes scheduled yet. Click "Add Class" to schedule a class.
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>

      <Dialog open={addClassDialogOpen} onOpenChange={setAddClassDialogOpen}>
        <DialogContent className="max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{isEditing ? 'Edit Class' : 'Add New Class'}</DialogTitle>
            <DialogDescription>
              {isEditing ? 'Update the class details below.' : 'Schedule a new class for your gym.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="class_type_id">Class Type</Label>
              {classTypesLoading ? (
                <div>Loading class types...</div>
              ) : (
                <Select 
                  value={classForm.class_type_id} 
                  onValueChange={handleClassTypeChange}
                >
                  <SelectTrigger id="class_type_id">
                    <SelectValue placeholder="Select a class type" />
                  </SelectTrigger>
                  <SelectContent>
                    {classTypes && classTypes.length > 0 && (
                      <>
                        {classTypes.map((type) => (
                          <SelectItem key={type.id} value={type.id}>{type.name}</SelectItem>
                        ))}
                        <hr className="my-1" />
                      </>
                    )}
                    <SelectItem value="create_new" className="text-primary font-medium">
                      <div className="flex items-center gap-2">
                        <Plus className="h-4 w-4" />
                        Create New Class Type
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              )}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="name">Class Name</Label>
              <Input
                id="name"
                value={classForm.name}
                onChange={(e) => setClassForm({ ...classForm, name: e.target.value })}
                placeholder="e.g., Beginner Gymnastics"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                type="date"
                value={classForm.date}
                onChange={(e) => setClassForm({ ...classForm, date: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="start_time">Start Time</Label>
              <Input
                id="start_time"
                type="time"
                value={classForm.start_time}
                onChange={(e) => setClassForm({ ...classForm, start_time: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end_time">End Time</Label>
              <Input
                id="end_time"
                type="time"
                value={classForm.end_time}
                onChange={(e) => setClassForm({ ...classForm, end_time: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="instructor">Instructor</Label>
              {staffLoading ? (
                <div className="flex items-center space-x-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm">Loading instructors...</span>
                </div>
              ) : (
                <Select 
                  value={classForm.instructor} 
                  onValueChange={handleInstructorChange}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select an instructor" />
                  </SelectTrigger>
                  <SelectContent>
                    {staffUsers && staffUsers.length > 0 && (
                      <>
                        {staffUsers.map((staff) => (
                          <SelectItem 
                            key={staff.id} 
                            value={staff.id}
                          >
                            {staff.fullName}
                          </SelectItem>
                        ))}
                        <hr className="my-1" />
                      </>
                    )}
                    <SelectItem value="create_new" className="text-primary font-medium">
                      <div className="flex items-center gap-2">
                        <Plus className="h-4 w-4" />
                        Create New Instructor
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="max_students">Max Students</Label>
              <Input
                id="max_students"
                type="number"
                value={classForm.max_students}
                onChange={(e) => setClassForm({ ...classForm, max_students: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="price">Base Monthly Price ($)</Label>
              <Input
                id="price"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={classForm.price}
                onChange={(e) => setClassForm({ ...classForm, price: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="min_age">Minimum Age (Optional)</Label>
                <Input
                  id="min_age"
                  type="number"
                  min="0"
                  max="100"
                  placeholder="e.g., 3"
                  value={classForm.min_age}
                  onChange={(e) => setClassForm({ ...classForm, min_age: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="max_age">Maximum Age (Optional)</Label>
                <Input
                  id="max_age"
                  type="number"
                  min="0"
                  max="100"
                  placeholder="e.g., 12"
                  value={classForm.max_age}
                  onChange={(e) => setClassForm({ ...classForm, max_age: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="gender">Class Gender</Label>
              <Select 
                value={classForm.gender} 
                onValueChange={(value: 'boys' | 'girls' | 'coed') => setClassForm({ ...classForm, gender: value })}
              >
                <SelectTrigger id="gender">
                  <SelectValue placeholder="Select gender restriction" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="coed">Co-ed</SelectItem>
                  <SelectItem value="boys">Boy's Class</SelectItem>
                  <SelectItem value="girls">Girl's Class</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="is_recurring"
                checked={classForm.is_recurring}
                onCheckedChange={(checked) => 
                  setClassForm({ ...classForm, is_recurring: checked as boolean })
                }
              />
              <Label htmlFor="is_recurring">Recurring weekly class</Label>
            </div>

            {/* Registration Fee Section */}
            <div className="space-y-4 border-t pt-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="registration_fee_required"
                  checked={classForm.registration_fee_required}
                  onCheckedChange={(checked) => 
                    setClassForm({ ...classForm, registration_fee_required: checked as boolean })
                  }
                />
                <Label htmlFor="registration_fee_required">Require registration fee</Label>
              </div>
              
              {classForm.registration_fee_required && (
                <div className="space-y-4 ml-6">
                  <div className="space-y-2">
                    <Label htmlFor="registration_fee">Registration Fee Amount ($)</Label>
                    <Input
                      id="registration_fee"
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={classForm.registration_fee}
                      onChange={(e) => setClassForm({ ...classForm, registration_fee: e.target.value })}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="registration_fee_description">Registration Fee Description (Optional)</Label>
                    <Input
                      id="registration_fee_description"
                      placeholder="e.g., One-time registration fee for new students"
                      value={classForm.registration_fee_description}
                      onChange={(e) => setClassForm({ ...classForm, registration_fee_description: e.target.value })}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Payment Plans Section */}
            <div className="border-t pt-4">
              <PaymentPlanForm
                plans={classForm.payment_plans}
                onChange={(plans) => setClassForm({ ...classForm, payment_plans: plans })}
                baseMonthlyPrice={parseFloat(classForm.price) || 0}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setAddClassDialogOpen(false);
              resetForm();
            }}>
              Cancel
            </Button>
            <Button onClick={handleAddClass}>
              {isEditing ? 'Update Class' : 'Add Class'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New Class Type Dialog */}
      <Dialog open={newClassTypeDialogOpen} onOpenChange={setNewClassTypeDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Class Type</DialogTitle>
            <DialogDescription>
              Add a new class type that you can use when scheduling classes.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateNewClassType} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new_class_type_name">Class Type Name</Label>
              <Input
                id="new_class_type_name"
                value={newClassTypeName}
                onChange={(e) => setNewClassTypeName(e.target.value)}
                placeholder="e.g., Beginner Gymnastics, Advanced Tumbling"
                required
              />
            </div>
            <DialogFooter>
              <Button 
                type="button"
                variant="outline" 
                onClick={() => {
                  setNewClassTypeDialogOpen(false);
                  setNewClassTypeName('');
                }}
              >
                Cancel
              </Button>
              <Button 
                type="submit"
                disabled={addClassTypeMutation.isPending || !newClassTypeName.trim()}
              >
                {addClassTypeMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  'Create Class Type'
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* New Instructor Dialog */}
      <Dialog open={newInstructorDialogOpen} onOpenChange={setNewInstructorDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Instructor</DialogTitle>
            <DialogDescription>
              Add a new staff member who can teach classes at your gym.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateNewInstructor} className="space-y-4">
            <div className="space-y-4">
              <div>
                <Label htmlFor="instructor_first_name">First Name</Label>
                <Input
                  id="instructor_first_name"
                  name="first_name"
                  value={newInstructorForm.first_name}
                  onChange={handleInstructorInputChange}
                  required
                />
              </div>
              <div>
                <Label htmlFor="instructor_last_name">Last Name</Label>
                <Input
                  id="instructor_last_name"
                  name="last_name"
                  value={newInstructorForm.last_name}
                  onChange={handleInstructorInputChange}
                  required
                />
              </div>
              <div>
                <Label htmlFor="instructor_email">Email</Label>
                <Input
                  id="instructor_email"
                  name="email"
                  type="email"
                  value={newInstructorForm.email}
                  onChange={handleInstructorInputChange}
                  required
                />
              </div>
              <div>
                <Label htmlFor="instructor_password">Password</Label>
                <Input
                  id="instructor_password"
                  name="password"
                  type="password"
                  value={newInstructorForm.password}
                  onChange={handleInstructorInputChange}
                  minLength={6}
                  required
                />
              </div>
            </div>
            <DialogFooter>
              <Button 
                type="button"
                variant="outline" 
                onClick={() => {
                  setNewInstructorDialogOpen(false);
                  setNewInstructorForm({ first_name: '', last_name: '', email: '', password: '' });
                }}
              >
                Cancel
              </Button>
              <Button 
                type="submit"
                disabled={addInstructorMutation.isPending}
              >
                {addInstructorMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  'Create Instructor'
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!classToDelete} onOpenChange={() => setClassToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Class</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this class? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="outline" onClick={() => setClassToDelete(null)}>
              No, keep it
            </Button>
            <Button variant="destructive" onClick={handleConfirmDelete}>
              Yes, delete it
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default ClassScheduler;
