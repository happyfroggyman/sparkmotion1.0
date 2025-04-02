import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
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

type Class = Database['public']['Tables']['classes']['Row'];

export function ClassScheduler() {
  const [addClassDialogOpen, setAddClassDialogOpen] = useState(false);
  const [classForm, setClassForm] = useState({
    gym_id: '',
    name: '',
    date: format(new Date(), 'yyyy-MM-dd'),
    start_time: '09:00',
    end_time: '10:00',
    instructor: '',
    max_students: '10', // Store as string for form input
  });

  const { profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch classes for the gym
  const { data: classes, isLoading: classesLoading } = useQuery({
    queryKey: ['classes', profile?.gym_id],
    queryFn: async (): Promise<Class[]> => {
      if (!profile?.gym_id) {
        throw new Error('Gym ID not found');
      }

      const { data, error } = await supabase
        .from('classes')
        .select('*')
        .eq('gym_id', profile.gym_id);

      if (error) {
        console.error('Error fetching classes:', error);
        throw error;
      }

      return data as Class[];
    },
    enabled: !!profile?.gym_id,
  });

  // Set gym_id in form state when profile is available
  useEffect(() => {
    if (profile?.gym_id) {
      setClassForm(prev => ({ ...prev, gym_id: profile.gym_id }));
    }
  }, [profile]);

  // Add class mutation
  const addClassMutation = useMutation({
    mutationFn: async (classData: Omit<Class, 'id' | 'created_at'>) => {
      const { data, error } = await supabase
        .from('classes')
        .insert({
          ...classData,
          schedule: `${classData.date} ${classData.start_time}-${classData.end_time}`
        })
        .select()
        .single();

      if (error) {
        console.error('Error adding class:', error);
        throw error;
      }

      return data as Class;
    },
    onSuccess: () => {
      toast({
        title: "Class Added",
        description: `Class "${classForm.name}" has been added successfully.`,
      });
      setAddClassDialogOpen(false);
      setClassForm({
        gym_id: profile?.gym_id || '',
        name: '',
        date: format(new Date(), 'yyyy-MM-dd'),
        start_time: '09:00',
        end_time: '10:00',
        instructor: '',
        max_students: '10',
      });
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

  const handleAddClass = () => {
    const newClass: Omit<Class, 'id' | 'created_at'> = {
      gym_id: classForm.gym_id,
      name: classForm.name,
      date: classForm.date,
      start_time: classForm.start_time,
      end_time: classForm.end_time,
      instructor: classForm.instructor,
      max_students: parseInt(classForm.max_students), // Convert string to number
    };

    addClassMutation.mutate(newClass);
  };

  // Example: If editing a class, convert number fields to strings for the form
  const handleEditClass = (cls: Class) => {
    setClassForm({
      gym_id: cls.gym_id,
      name: cls.name,
      date: cls.date,
      start_time: cls.start_time,
      end_time: cls.end_time,
      instructor: cls.instructor,
      max_students: cls.max_students.toString(), // Convert number to string
    });
    setAddClassDialogOpen(true);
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
          <CardTitle>Scheduled Classes</CardTitle>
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
                  <TableHead>Max Students</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {classes?.map(cls => (
                  <TableRow key={cls.id}>
                    <TableCell>{cls.name}</TableCell>
                    <TableCell>{format(new Date(cls.date), 'MMM d, yyyy')}</TableCell>
                    <TableCell>{`${cls.start_time} - ${cls.end_time}`}</TableCell>
                    <TableCell>{cls.instructor}</TableCell>
                    <TableCell>{cls.max_students}</TableCell>
                    <TableCell>
                      <Button variant="outline" size="sm" onClick={() => handleEditClass(cls)}>
                        Edit
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Add Class Dialog */}
      <Dialog open={addClassDialogOpen} onOpenChange={setAddClassDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Class</DialogTitle>
            <DialogDescription>
              Schedule a new class for your gym.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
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
              <Input
                id="instructor"
                value={classForm.instructor}
                onChange={(e) => setClassForm({ ...classForm, instructor: e.target.value })}
                placeholder="e.g., Coach Emma"
              />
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
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddClassDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleAddClass}>Add Class</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
