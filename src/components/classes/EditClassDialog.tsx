import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useQueryClient } from '@tanstack/react-query';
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
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Class, parsePaymentPlans } from '@/types/Class';
import { PaymentPlan } from '@/types/PaymentPlan';
import { PaymentPlanForm } from './PaymentPlanForm';

interface EditClassDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  classData: Class | null;
  onSuccess: () => void;
}

interface Staff {
  id: string;
  first_name: string;
  last_name: string;
}

interface ClassType {
  id: string;
  name: string;
}

const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday', 
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday'
];

export const EditClassDialog: React.FC<EditClassDialogProps> = ({
  open,
  onOpenChange,
  classData,
  onSuccess,
}) => {
  const { profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    start_time: '',
    end_time: '',
    day_of_week: '',
    instructor_id: '',
    max_students: 10,
    price: 0,
    min_age: '',
    max_age: '',
    class_type_id: '',
    registration_fee: 0,
    registration_fee_required: false,
    registration_fee_description: '',
    gender: 'coed' as 'boys' | 'girls' | 'coed',
    payment_plans: [] as PaymentPlan[],
  });
  const [loading, setLoading] = useState(false);

  // Fetch staff members (instructors) for the gym
  const { data: staff, isLoading: staffLoading } = useQuery({
    queryKey: ['staff', profile?.gym_id],
    queryFn: async () => {
      if (!profile?.gym_id) return [];
      
      const { data, error } = await supabase
        .from('users')
        .select('id, first_name, last_name')
        .eq('gym_id', profile.gym_id)
        .in('role', ['admin', 'staff']);
        
      if (error) throw error;
      return data as Staff[];
    },
    enabled: !!profile?.gym_id && open,
  });

  // Fetch class types for the gym
  const { data: classTypes, isLoading: classTypesLoading } = useQuery({
    queryKey: ['class-types', profile?.gym_id],
    queryFn: async () => {
      if (!profile?.gym_id) return [];
      
      const { data, error } = await supabase
        .from('class_types')
        .select('id, name')
        .eq('gym_id', profile.gym_id);
        
      if (error) throw error;
      return data as ClassType[];
    },
    enabled: !!profile?.gym_id && open,
  });

  useEffect(() => {
    if (classData) {
      setFormData({
        name: classData.name || '',
        description: classData.description || '',
        start_time: classData.start_time || '',
        end_time: classData.end_time || '',
        day_of_week: classData.day_of_week || '',
        instructor_id: classData.instructor || '',
        max_students: classData.max_students || 10,
        price: classData.price || 0,
        min_age: classData.min_age?.toString() || '',
        max_age: classData.max_age?.toString() || '',
        class_type_id: classData.class_type_id || '',
        registration_fee: (classData as any).registration_fee || 0,
        registration_fee_required: (classData as any).registration_fee_required || false,
        registration_fee_description: (classData as any).registration_fee_description || '',
        gender: classData.gender || 'coed',
        payment_plans: parsePaymentPlans(classData.payment_plans),
      });
    }
  }, [classData]);

  const handleInputChange = (field: string, value: string | number | boolean) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async () => {
    if (!classData?.id) {
      toast({
        title: 'Error',
        description: 'No class selected for editing',
        variant: 'destructive',
      });
      return;
    }

    if (!formData.name.trim() || !formData.start_time || !formData.end_time) {
      toast({
        title: 'Error',
        description: 'Please fill in all required fields',
        variant: 'destructive',
      });
      return;
    }

    // Validate age range
    const minAge = formData.min_age ? parseInt(formData.min_age) : null;
    const maxAge = formData.max_age ? parseInt(formData.max_age) : null;
    
    if (minAge && maxAge && minAge > maxAge) {
      toast({
        title: 'Error',
        description: 'Minimum age cannot be greater than maximum age',
        variant: 'destructive',
      });
      return;
    }

    // Validate price
    if (formData.price < 0) {
      toast({
        title: 'Error',
        description: 'Price cannot be negative',
        variant: 'destructive',
      });
      return;
    }

    // Validate registration fee
    if (formData.registration_fee < 0) {
      toast({
        title: 'Error',
        description: 'Registration fee cannot be negative',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase
        .from('classes')
        .update({
          name: formData.name.trim(),
          description: formData.description.trim() || null,
          start_time: formData.start_time,
          end_time: formData.end_time,
          day_of_week: formData.day_of_week || null,
          instructor: formData.instructor_id || null,
          max_students: formData.max_students,
          price: formData.price,
          min_age: minAge,
          max_age: maxAge,
          class_type_id: formData.class_type_id || null,
          registration_fee: formData.registration_fee,
          registration_fee_required: formData.registration_fee_required,
          registration_fee_description: formData.registration_fee_description || null,
          gender: formData.gender,
          payment_plans: formData.payment_plans as unknown as any,
        })
        .eq('id', classData.id)
        .eq('gym_id', profile?.gym_id);

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Class updated successfully',
      });

      // Invalidate and refetch queries to update the UI
      queryClient.invalidateQueries({ queryKey: ['class-details', classData.id] });
      queryClient.invalidateQueries({ queryKey: ['classes'] });
      
      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error('Error updating class:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to update class',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Edit Class</DialogTitle>
        </DialogHeader>
        
        <ScrollArea className="h-[60vh] pr-4">
          <div className="space-y-4 pb-4">
            {/* Class Name */}
            <div>
              <Label htmlFor="name">Class Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                placeholder="Enter class name"
              />
            </div>

            {/* Description */}
            <div>
              <Label htmlFor="description">Description (Optional)</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                placeholder="Describe what this class is about, what students will learn, etc."
                rows={3}
              />
            </div>

            {/* Class Type */}
            <div>
              <Label htmlFor="class_type">Class Type</Label>
              <Select
                value={formData.class_type_id}
                onValueChange={(value) => handleInputChange('class_type_id', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select class type" />
                </SelectTrigger>
                <SelectContent>
                  {classTypesLoading ? (
                    <div className="p-2 text-center text-sm text-muted-foreground">
                      Loading class types...
                    </div>
                  ) : classTypes && classTypes.length > 0 ? (
                    classTypes.map((type) => (
                      <SelectItem key={type.id} value={type.id}>
                        {type.name}
                      </SelectItem>
                    ))
                  ) : (
                    <div className="p-2 text-center text-sm text-muted-foreground">
                      No class types found
                    </div>
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Start Time */}
            <div>
              <Label htmlFor="start_time">Start Time *</Label>
              <Input
                id="start_time"
                type="time"
                value={formData.start_time}
                onChange={(e) => handleInputChange('start_time', e.target.value)}
              />
            </div>

            {/* End Time */}
            <div>
              <Label htmlFor="end_time">End Time *</Label>
              <Input
                id="end_time"
                type="time"
                value={formData.end_time}
                onChange={(e) => handleInputChange('end_time', e.target.value)}
              />
            </div>

            {/* Day of Week */}
            <div>
              <Label htmlFor="day_of_week">Day of Week</Label>
              <Select
                value={formData.day_of_week}
                onValueChange={(value) => handleInputChange('day_of_week', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select day of week" />
                </SelectTrigger>
                <SelectContent>
                  {DAYS_OF_WEEK.map((day) => (
                    <SelectItem key={day} value={day}>
                      {day}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Instructor */}
            <div>
              <Label htmlFor="instructor">Instructor</Label>
              <Select
                value={formData.instructor_id}
                onValueChange={(value) => handleInputChange('instructor_id', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select instructor" />
                </SelectTrigger>
                <SelectContent>
                  {staffLoading ? (
                    <div className="p-2 text-center text-sm text-muted-foreground">
                      Loading staff...
                    </div>
                  ) : staff && staff.length > 0 ? (
                    staff.map((member) => (
                      <SelectItem key={member.id} value={member.id}>
                        {member.first_name} {member.last_name}
                      </SelectItem>
                    ))
                  ) : (
                    <div className="p-2 text-center text-sm text-muted-foreground">
                      No staff members found
                    </div>
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Price */}
            <div>
              <Label htmlFor="price">Price ($)</Label>
              <Input
                id="price"
                type="number"
                min="0"
                step="0.01"
                value={formData.price}
                onChange={(e) => handleInputChange('price', parseFloat(e.target.value) || 0)}
                placeholder="0.00"
              />
            </div>

            {/* Age Range */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="min_age">Min Age</Label>
                <Input
                  id="min_age"
                  type="number"
                  min="1"
                  max="99"
                  value={formData.min_age}
                  onChange={(e) => handleInputChange('min_age', e.target.value)}
                  placeholder="Any"
                />
              </div>
              <div>
                <Label htmlFor="max_age">Max Age</Label>
                <Input
                  id="max_age"
                  type="number"
                  min="1"
                  max="99"
                  value={formData.max_age}
                  onChange={(e) => handleInputChange('max_age', e.target.value)}
                  placeholder="Any"
                />
              </div>
            </div>

            {/* Gender */}
            <div>
              <Label htmlFor="gender">Class Gender</Label>
              <Select
                value={formData.gender}
                onValueChange={(value: 'boys' | 'girls' | 'coed') => handleInputChange('gender', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select gender restriction" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="coed">Co-ed</SelectItem>
                  <SelectItem value="boys">Boy's Class</SelectItem>
                  <SelectItem value="girls">Girl's Class</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Max Students */}
            <div>
              <Label htmlFor="max_students">Maximum Students</Label>
              <Input
                id="max_students"
                type="number"
                min="1"
                max="100"
                value={formData.max_students}
                onChange={(e) => handleInputChange('max_students', parseInt(e.target.value) || 10)}
              />
            </div>

            {/* Registration Fee Section */}
            <div className="space-y-4 border-t pt-4">
              <h4 className="font-medium text-sm">Registration Fee (Optional)</h4>
              
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="registration_fee_required"
                  checked={formData.registration_fee_required}
                  onChange={(e) => handleInputChange('registration_fee_required', e.target.checked)}
                  className="rounded border-gray-300"
                />
                <Label htmlFor="registration_fee_required">Require registration fee for this class</Label>
              </div>

              {formData.registration_fee_required && (
                <div className="space-y-3 pl-6">
                  <div>
                    <Label htmlFor="registration_fee">Registration Fee Amount ($)</Label>
                    <Input
                      id="registration_fee"
                      type="number"
                      min="0"
                      step="0.01"
                      value={formData.registration_fee}
                      onChange={(e) => handleInputChange('registration_fee', parseFloat(e.target.value) || 0)}
                      placeholder="0.00"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="registration_fee_description">Description (Optional)</Label>
                    <Input
                      id="registration_fee_description"
                      value={formData.registration_fee_description}
                      onChange={(e) => handleInputChange('registration_fee_description', e.target.value)}
                      placeholder="e.g., One-time registration fee for new students"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Payment Plans Section */}
            <div className="border-t pt-4">
              <PaymentPlanForm
                plans={formData.payment_plans}
                onChange={(plans) => setFormData(prev => ({ ...prev, payment_plans: plans }))}
              />
            </div>
          </div>
        </ScrollArea>

        <DialogFooter className="mt-4">
          <Button variant="outline" onClick={handleCancel} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? 'Updating...' : 'Update Class'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};