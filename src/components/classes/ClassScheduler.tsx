
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CalendarIcon, Clock, Plus, Save, Trash2, User } from "lucide-react";
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface ClassSchedulerProps {
  onClassAdded?: () => void;
}

interface ClassType {
  id: string;
  name: string;
  description?: string;
  color?: string;
}

export function ClassScheduler({ onClassAdded }: ClassSchedulerProps) {
  const { gymData } = useAuth();
  const { toast } = useToast();
  const [classTypes, setClassTypes] = useState<ClassType[]>([]);
  const [loading, setLoading] = useState(false);
  const [savingClass, setSavingClass] = useState(false);
  const [selectedDay, setSelectedDay] = useState("Monday");
  const [formData, setFormData] = useState({
    name: "",
    instructor: "",
    start_time: "08:00",
    end_time: "09:00",
    date: "2024-05-01",
    max_students: 20,
    class_type_id: "",
  });

  const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  useEffect(() => {
    fetchClassTypes();
  }, []);

  const fetchClassTypes = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('class_types')
        .select('*')
        .order('name');

      if (error) throw error;
      setClassTypes(data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to load class types: " + error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: name === 'max_students' ? parseInt(value) || 0 : value,
    });
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData({
      ...formData,
      [name]: value
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.instructor || !formData.start_time || !formData.end_time) {
      toast({
        title: "Missing information",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    try {
      setSavingClass(true);
      
      // Format data for Supabase
      const classData = {
        gym_id: gymData?.id,
        name: formData.name,
        instructor: formData.instructor,
        start_time: formData.start_time,
        end_time: formData.end_time,
        date: formData.date,
        max_students: formData.max_students,
        class_type_id: formData.class_type_id || null,
      };
      
      // Insert the new class
      const { data, error } = await supabase
        .from('classes')
        .insert(classData)
        .select()
        .single();

      if (error) throw error;
      
      toast({
        title: "Class added",
        description: `${formData.name} has been added to the schedule`,
      });
      
      // Reset form
      setFormData({
        name: "",
        instructor: "",
        start_time: "08:00",
        end_time: "09:00",
        date: formData.date,
        max_students: 20,
        class_type_id: "",
      });
      
      // Notify parent component if callback provided
      if (onClassAdded) {
        onClassAdded();
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to add class: " + error.message,
        variant: "destructive",
      });
      console.error("Error adding class:", error);
    } finally {
      setSavingClass(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Add New Class</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Class Name</Label>
                <Input
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="e.g., Beginner Gymnastics"
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="class_type_id">Class Type</Label>
                <Select 
                  value={formData.class_type_id} 
                  onValueChange={(value) => handleSelectChange('class_type_id', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select class type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">None</SelectItem>
                    {classTypes.map((type) => (
                      <SelectItem key={type.id} value={type.id}>
                        {type.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="instructor">Instructor</Label>
                <div className="relative">
                  <Input
                    id="instructor"
                    name="instructor"
                    value={formData.instructor}
                    onChange={handleInputChange}
                    placeholder="Instructor name"
                    className="pl-9"
                    required
                  />
                  <User className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="max_students">Max Students</Label>
                <Input
                  id="max_students"
                  name="max_students"
                  type="number"
                  value={formData.max_students}
                  onChange={handleInputChange}
                  min="1"
                  max="100"
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="date">Date</Label>
                <div className="relative">
                  <Input
                    id="date"
                    name="date"
                    type="date"
                    value={formData.date}
                    onChange={handleInputChange}
                    className="pl-9"
                    required
                  />
                  <CalendarIcon className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="start_time">Start Time</Label>
                  <div className="relative">
                    <Input
                      id="start_time"
                      name="start_time"
                      type="time"
                      value={formData.start_time}
                      onChange={handleInputChange}
                      className="pl-9"
                      required
                    />
                    <Clock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="end_time">End Time</Label>
                  <div className="relative">
                    <Input
                      id="end_time"
                      name="end_time"
                      type="time"
                      value={formData.end_time}
                      onChange={handleInputChange}
                      className="pl-9"
                      required
                    />
                    <Clock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  </div>
                </div>
              </div>
            </div>
            
            <div className="flex justify-end">
              <Button type="submit" disabled={savingClass} className="flex items-center gap-2">
                {savingClass ? "Saving..." : (
                  <>
                    <Plus className="h-4 w-4" /> Add Class
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
