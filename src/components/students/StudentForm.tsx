
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { 
  Card, 
  CardContent, 
  CardFooter 
} from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Student } from '@/types/supabase';
import { ProfilePictureUpload } from './ProfilePictureUpload';

interface StudentFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
}

interface StudentData {
  gym_id: string;
  parent_id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string | null;
  gender: string | null;
  skill_level: string | null;
  medical_info: string | null;
  avatar_url?: string | null;
  relationship?: string | null;
}

export function StudentForm({ onSuccess, onCancel }: StudentFormProps) {
  const { toast } = useToast();
  const { user, gymData } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  
  // Form state
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    gender: '',
    skill_level: '',
    medical_info: '',
    relationship: ''
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target;
    setFormData(prev => ({ ...prev, [id]: value }));
  };

  const handleSelectChange = (id: string, value: string) => {
    setFormData(prev => ({ ...prev, [id]: value }));
  };

  const handleAvatarSuccess = (url: string) => {
    setAvatarUrl(url);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) {
      toast({
        title: 'Authentication required',
        description: 'You must be logged in to add students',
        variant: 'destructive',
      });
      return;
    }
    
    if (!gymData?.id) {
      toast({
        title: 'Gym information missing',
        description: 'Gym information is required to add a student',
        variant: 'destructive',
      });
      return;
    }
    
    setIsSubmitting(true);

    // Map form data to match the students table schema
    const studentData: StudentData = {
      gym_id: gymData.id,
      parent_id: user.id, // Use the authenticated user's ID as parent_id
      first_name: formData.first_name,
      last_name: formData.last_name,
      date_of_birth: formData.date_of_birth || null,
      gender: formData.gender || null,
      skill_level: formData.skill_level || null,
      medical_info: formData.medical_info || null,
      avatar_url: avatarUrl,
      relationship: formData.relationship || null
    };

    try {
      // Insert student into Supabase
      const { error } = await supabase
        .from('students')
        .insert(studentData);

      if (error) throw error;

      toast({
        title: 'Student registered successfully',
        description: `${formData.first_name} ${formData.last_name} has been added to your account.`,
      });

      // Call onSuccess callback if provided
      if (onSuccess) onSuccess();
      
    } catch (error: any) {
      toast({
        title: 'Error registering student',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <Card className="border-0 shadow-none">
        <CardContent className="space-y-6 pt-0">
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Student Information</h3>
            
            {/* Profile Picture Upload */}
            <div className="flex flex-col items-center mb-6">
              <ProfilePictureUpload 
                studentId="temp" 
                currentAvatarUrl={null} 
                studentName={`${formData.first_name || 'New'} ${formData.last_name || 'Student'}`} 
                onSuccess={handleAvatarSuccess} 
              />
              <p className="text-xs text-muted-foreground mt-2">Optional: Upload a profile picture</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="first_name">First Name*</Label>
                <Input 
                  id="first_name" 
                  placeholder="Enter first name" 
                  value={formData.first_name}
                  onChange={handleChange}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="last_name">Last Name*</Label>
                <Input 
                  id="last_name" 
                  placeholder="Enter last name" 
                  value={formData.last_name}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="date_of_birth">Date of Birth</Label>
                <Input 
                  id="date_of_birth" 
                  type="date" 
                  value={formData.date_of_birth}
                  onChange={handleChange}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="gender">Gender</Label>
                <Select onValueChange={(value) => handleSelectChange('gender', value)}>
                  <SelectTrigger id="gender">
                    <SelectValue placeholder="Select gender" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="skill_level">Skill Level</Label>
                <Select onValueChange={(value) => handleSelectChange('skill_level', value)}>
                  <SelectTrigger id="skill_level">
                    <SelectValue placeholder="Select level" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="beginner">Beginner</SelectItem>
                    <SelectItem value="intermediate">Intermediate</SelectItem>
                    <SelectItem value="advanced">Advanced</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            {/* Relationship Field */}
            <div className="space-y-2">
              <Label htmlFor="relationship">Your Relationship to Student*</Label>
              <Select onValueChange={(value) => handleSelectChange('relationship', value)} required>
                <SelectTrigger id="relationship">
                  <SelectValue placeholder="Select relationship" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="parent">Parent</SelectItem>
                  <SelectItem value="guardian">Guardian</SelectItem>
                  <SelectItem value="grandparent">Grandparent</SelectItem>
                  <SelectItem value="other_family">Other Family Member</SelectItem>
                  <SelectItem value="caregiver">Caregiver</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="medical_info">Medical Information</Label>
              <Textarea 
                id="medical_info" 
                placeholder="Enter any relevant medical information, allergies, or special needs" 
                className="min-h-[80px]"
                value={formData.medical_info}
                onChange={handleChange}
              />
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex justify-between">
          <Button 
            type="button" 
            variant="outline" 
            onClick={onCancel}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Registering...' : 'Register Student'}
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
