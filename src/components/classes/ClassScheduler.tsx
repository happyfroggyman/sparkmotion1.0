
import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TimeInput } from '@/components/ui/time-input';
import { useToast } from '@/hooks/use-toast';

interface ClassSchedulerProps {
  onClassAdded: () => void;
}

export function ClassScheduler({ onClassAdded }: ClassSchedulerProps) {
  const { gymData } = useAuth();
  const { toast } = useToast();
  
  const [classTypes, setClassTypes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    date: '',
    startTime: '',
    endTime: '',
    instructor: '',
    maxStudents: '20', // Changed to string for form handling
    classTypeId: ''
  });

  // Fetch class types
  useEffect(() => {
    const fetchClassTypes = async () => {
      if (!gymData?.id) return;
      
      const { data, error } = await supabase
        .from('class_types')
        .select('*')
        .eq('gym_id', gymData.id);
        
      if (error) {
        console.error('Error fetching class types:', error);
        return;
      }
      
      setClassTypes(data || []);
    };
    
    fetchClassTypes();
  }, [gymData]);

  // Handle form input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Handle select changes
  const handleSelectChange = (name, value) => {
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!gymData?.id) {
      toast({
        title: 'Error',
        description: 'Gym data not found',
        variant: 'destructive'
      });
      return;
    }
    
    setLoading(true);
    
    try {
      // Construct class schedule string
      const schedule = `Every ${formData.date} from ${formData.startTime} to ${formData.endTime}`;
      
      // Insert into classes table
      const { data, error } = await supabase
        .from('classes')
        .insert({
          gym_id: gymData.id,
          name: formData.name,
          class_type_id: formData.classTypeId,
          date: formData.date,
          start_time: formData.startTime,
          end_time: formData.endTime,
          instructor: formData.instructor,
          max_students: parseInt(formData.maxStudents),
          schedule: schedule
        })
        .select();
      
      if (error) throw error;
      
      toast({
        title: 'Success',
        description: 'Class scheduled successfully',
      });
      
      // Reset form
      setFormData({
        name: '',
        date: '',
        startTime: '',
        endTime: '',
        instructor: '',
        maxStudents: '20',
        classTypeId: ''
      });
      
      // Notify parent component
      onClassAdded();
      
    } catch (error) {
      console.error('Error scheduling class:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to schedule class',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Schedule a New Class</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Class Name</label>
              <Input
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1">Class Type</label>
              <Select
                value={formData.classTypeId}
                onValueChange={(value) => handleSelectChange('classTypeId', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select class type" />
                </SelectTrigger>
                <SelectContent>
                  {classTypes.map((type) => (
                    <SelectItem key={type.id} value={type.id}>
                      {type.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1">Day</label>
              <Select
                value={formData.date}
                onValueChange={(value) => handleSelectChange('date', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select day" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Monday">Monday</SelectItem>
                  <SelectItem value="Tuesday">Tuesday</SelectItem>
                  <SelectItem value="Wednesday">Wednesday</SelectItem>
                  <SelectItem value="Thursday">Thursday</SelectItem>
                  <SelectItem value="Friday">Friday</SelectItem>
                  <SelectItem value="Saturday">Saturday</SelectItem>
                  <SelectItem value="Sunday">Sunday</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1">Instructor</label>
              <Input
                name="instructor"
                value={formData.instructor}
                onChange={handleChange}
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1">Start Time</label>
              <Input
                type="time"
                name="startTime"
                value={formData.startTime}
                onChange={handleChange}
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1">End Time</label>
              <Input
                type="time"
                name="endTime"
                value={formData.endTime}
                onChange={handleChange}
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1">Max Students</label>
              <Input
                type="number"
                name="maxStudents"
                value={formData.maxStudents}
                onChange={handleChange}
                min="1"
                required
              />
            </div>
          </div>
          
          <Button type="submit" disabled={loading}>
            {loading ? 'Scheduling...' : 'Schedule Class'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
