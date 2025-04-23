
import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface ClassSchedulerProps {
  onClassAdded?: () => void;
}

export const ClassScheduler: React.FC<ClassSchedulerProps> = ({ onClassAdded }) => {
  const [name, setName] = useState('');
  const [instructor, setInstructor] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [maxStudents, setMaxStudents] = useState(10);
  const [classTypeId, setClassTypeId] = useState('');
  const [classTypes, setClassTypes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const { gymData } = useAuth();

  useEffect(() => {
    const fetchClassTypes = async () => {
      if (!gymData?.id) return;
      
      try {
        const { data, error } = await supabase
          .from('class_types')
          .select('*')
          .eq('gym_id', gymData.id);
          
        if (error) throw error;
        
        if (data) {
          setClassTypes(data);
          if (data.length > 0) {
            setClassTypeId(data[0].id);
          }
        }
      } catch (error: any) {
        console.error('Error fetching class types:', error.message);
        toast({
          variant: "destructive",
          title: "Failed to load class types",
          description: error.message,
        });
      }
    };
    
    fetchClassTypes();
  }, [gymData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!date || !startTime || !endTime || !name || !instructor || !classTypeId) {
      toast({
        variant: "destructive",
        title: "Missing Information",
        description: "Please fill out all fields",
      });
      return;
    }
    
    setLoading(true);
    
    try {
      const formattedDate = date.toISOString().split('T')[0];
      
      // Create class schedule string in format "Day HH:MM-HH:MM"
      const dayOfWeek = new Date(formattedDate).toLocaleString('en-us', { weekday: 'short' });
      const scheduleString = `${dayOfWeek} ${startTime}-${endTime}`;
      
      // First, insert the class
      const { data, error } = await supabase
        .from('classes')
        .insert({
          gym_id: gymData?.id,
          name: name,
          instructor: instructor,
          start_time: startTime,
          end_time: endTime,
          date: formattedDate,
          max_students: maxStudents,
          class_type_id: classTypeId,
          schedule: scheduleString // Add the missing schedule property
        });
        
      if (error) throw error;
      
      toast({
        title: "Class Created",
        description: `${name} has been scheduled for ${formattedDate}`,
      });
      
      // Reset form
      setName('');
      setInstructor('');
      setStartTime('');
      setEndTime('');
      setDate(new Date());
      setMaxStudents(10);
      
      // Trigger refresh if callback provided
      if (onClassAdded) {
        onClassAdded();
      }
      
    } catch (error: any) {
      console.error('Error scheduling class:', error.message);
      toast({
        variant: "destructive",
        title: "Failed to schedule class",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Schedule a Class</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Class Name</Label>
              <Input 
                id="name" 
                value={name} 
                onChange={(e) => setName(e.target.value)} 
                placeholder="Beginner Gymnastics"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="instructor">Instructor</Label>
              <Input 
                id="instructor" 
                value={instructor} 
                onChange={(e) => setInstructor(e.target.value)} 
                placeholder="Jane Smith"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="class-type">Class Type</Label>
              <Select value={classTypeId} onValueChange={(value) => setClassTypeId(value)}>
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
            
            <div className="space-y-2">
              <Label htmlFor="max-students">Max Students</Label>
              <Input 
                id="max-students" 
                type="number" 
                min="1" 
                value={maxStudents} 
                onChange={(e) => setMaxStudents(parseInt(e.target.value))} 
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="start-time">Start Time</Label>
              <Input 
                id="start-time" 
                type="time" 
                value={startTime} 
                onChange={(e) => setStartTime(e.target.value)} 
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="end-time">End Time</Label>
              <Input 
                id="end-time" 
                type="time" 
                value={endTime} 
                onChange={(e) => setEndTime(e.target.value)} 
              />
            </div>
          </div>
          
          <div className="space-y-2">
            <Label>Date</Label>
            <Calendar
              mode="single"
              selected={date}
              onSelect={(date) => setDate(date)}
              className="border rounded-md mx-auto"
            />
          </div>
          
          <CardFooter className="px-0 pt-4">
            <Button type="submit" className="ml-auto" disabled={loading}>
              {loading ? "Scheduling..." : "Schedule Class"}
            </Button>
          </CardFooter>
        </form>
      </CardContent>
    </Card>
  );
};
