import React, { useState, useEffect } from 'react';
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { CalendarIcon } from "lucide-react"
import { DatePicker } from "@/components/ui/date-picker"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";

interface StudentFormProps {
  onSuccess: () => void;
  onCancel: () => void;
}

export const StudentForm: React.FC<StudentFormProps> = ({ onSuccess, onCancel }) => {
  const { profile } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    gender: '',
    relationship: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    zip: '',
    medical_info: '',
    skill_level: '',
    avatar_url: ''
  });
  const [isSaving, setIsSaving] = useState(false);
  
  // Function to handle form submission
  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    
    if (!profile?.id) {
      toast({
        title: "Error",
        description: "Parent profile not found. Please ensure your profile is set up.",
        variant: "destructive"
      });
      return;
    }
    
    setIsSaving(true);
    try {
      const { data, error } = await supabase
        .from('students')
        .insert([
          {
            ...formData,
            parent_id: profile.id,
          },
        ]);
        
      if (error) {
        throw error;
      }
      
      toast({
        title: "Success",
        description: "Student registered successfully!",
      });
      
      // Notify parent component of success
      onSuccess();
    } catch (error: any) {
      console.error("Error registering student:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to register student. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };
  
  // Function to handle input changes
  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };
  
  // Function to handle date changes
  const handleDateChange = (date: Date | undefined) => {
    if (date) {
      const formattedDate = format(date, 'yyyy-MM-dd');
      setFormData(prev => ({
        ...prev,
        date_of_birth: formattedDate
      }));
    }
  };
  
  // Function to handle select changes
  const handleSelectChange = (name: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };
  
  useEffect(() => {
    const fetchProfile = async () => {
      if (!profile?.id) return;

      // Try to pre-fill form with parent's contact info if available
      if (profile && !formData.phone) {
        try {
          const { data: parentData, error: parentError } = await supabase
            .from('users')
            .select('email')
            .eq('id', profile.id)
            .single();

          // Only update if we have data and the fields aren't already filled
          if (parentData) {
            setFormData(prev => ({
              ...prev,
              email: parentData.email || '',
              // Don't set these fields as they don't exist in the users table
              // phone: parentData.phone || '',  
              // address: parentData.address || '',
              // city: parentData.city || '',
              // state: parentData.state || '',
              // zip: parentData.zip || ''
            }));
          }
        } catch (err) {
          console.error("Error fetching parent data:", err);
        }
      }
    };
    
    fetchProfile();
  }, [profile, formData.phone]);

  return (
    <ScrollArea className="h-[65vh] pr-4">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="first_name">First Name</Label>
            <Input
              type="text"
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
              type="text"
              id="last_name"
              name="last_name"
              value={formData.last_name}
              onChange={handleInputChange}
              required
            />
          </div>
        </div>
        
        <div>
          <Label>Date of Birth</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant={"outline"}
                className={cn(
                  "w-[240px] justify-start text-left font-normal",
                  !formData.date_of_birth && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {formData.date_of_birth ? (
                  format(new Date(formData.date_of_birth), "PPP")
                  ) : (
                    <span>Pick a date</span>
                    )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <DatePicker
                mode="single"
                selected={formData.date_of_birth ? new Date(formData.date_of_birth) : undefined}
                onSelect={handleDateChange}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>
        
        <div>
          <Label htmlFor="gender">Gender</Label>
          <Select onValueChange={(value) => handleSelectChange('gender', value)}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select gender" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="male">Male</SelectItem>
              <SelectItem value="female">Female</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <div>
          <Label htmlFor="relationship">Relationship to Student</Label>
          <Input
            type="text"
            id="relationship"
            name="relationship"
            value={formData.relationship}
            onChange={handleInputChange}
          />
        </div>
        
        <div>
          <Label htmlFor="email">Email</Label>
          <Input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleInputChange}
          />
        </div>
        
        <div>
          <Label htmlFor="phone">Phone</Label>
          <Input
            type="tel"
            id="phone"
            name="phone"
            value={formData.phone}
            onChange={handleInputChange}
          />
        </div>
        
        <div>
          <Label htmlFor="address">Address</Label>
          <Input
            type="text"
            id="address"
            name="address"
            value={formData.address}
            onChange={handleInputChange}
          />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <Label htmlFor="city">City</Label>
            <Input
              type="text"
              id="city"
              name="city"
              value={formData.city}
              onChange={handleInputChange}
            />
          </div>
          <div>
            <Label htmlFor="state">State</Label>
            <Input
              type="text"
              id="state"
              name="state"
              value={formData.state}
              onChange={handleInputChange}
            />
          </div>
          <div>
            <Label htmlFor="zip">ZIP Code</Label>
            <Input
              type="text"
              id="zip"
              name="zip"
              value={formData.zip}
              onChange={handleInputChange}
            />
          </div>
        </div>
        
        <div>
          <Label htmlFor="medical_info">Medical Information</Label>
          <Input
            type="text"
            id="medical_info"
            name="medical_info"
            value={formData.medical_info}
            onChange={handleInputChange}
          />
        </div>
        
        <div>
          <Label htmlFor="skill_level">Skill Level</Label>
          <Input
            type="text"
            id="skill_level"
            name="skill_level"
            value={formData.skill_level}
            onChange={handleInputChange}
          />
        </div>
        
        <div>
          <Label htmlFor="avatar_url">Avatar URL</Label>
          <Input
            type="url"
            id="avatar_url"
            name="avatar_url"
            value={formData.avatar_url}
            onChange={handleInputChange}
          />
        </div>
        
        <div className="flex justify-end space-x-2">
          <Button variant="secondary" onClick={onCancel}>Cancel</Button>
          <Button type="submit" disabled={isSaving}>
            {isSaving ? "Registering..." : "Register Student"}
          </Button>
        </div>
      </form>
    </ScrollArea>
  );
};
