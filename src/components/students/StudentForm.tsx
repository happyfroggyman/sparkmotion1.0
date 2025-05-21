
import { useState, useEffect } from 'react';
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
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  zip?: string | null;
}

interface ParentData {
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  zip?: string | null;
}

export function StudentForm({ onSuccess, onCancel }: StudentFormProps) {
  const { toast } = useToast();
  const { user, gymData } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [parentData, setParentData] = useState<ParentData>({});
  const [isLoadingParentData, setIsLoadingParentData] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    gender: '',
    skill_level: '',
    medical_info: '',
    relationship: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    state: '',
    zip: ''
  });

  // Fetch parent data
  useEffect(() => {
    const fetchParentData = async () => {
      if (!user?.id) return;
      
      setIsLoadingParentData(true);
      try {
        // First try to get parent data from users table
        const { data: userData, error: userError } = await supabase
          .from('users')
          .select('email')
          .eq('id', user.id)
          .single();

        if (userError) throw userError;
        
        // Create a parentInfo object with proper type checking
        const parentInfo: ParentData = {
          email: userData?.email || null,
          phone: null,
          address: null,
          city: null,
          state: null,
          zip: null
        };
        
        // Try to get additional profile data if it exists
        try {
          const { data: profileData } = await supabase
            .from('profiles')
            .select('phone, address, city, state, zip')
            .eq('id', user.id)
            .maybeSingle();
            
          // If profile data was found, use it
          if (profileData) {
            parentInfo.phone = profileData.phone || null;
            parentInfo.address = profileData.address || null;
            parentInfo.city = profileData.city || null;
            parentInfo.state = profileData.state || null;
            parentInfo.zip = profileData.zip || null;
          }
        } catch (profileError) {
          // It's okay if there's no profile data, just log and continue
          console.log('No profile data found:', profileError);
        }
        
        setParentData(parentInfo);
        
        // Pre-fill the form with parent data
        setFormData(prev => ({
          ...prev,
          email: parentInfo.email || '',
          phone: parentInfo.phone || '',
          address: parentInfo.address || '',
          city: parentInfo.city || '',
          state: parentInfo.state || '',
          zip: parentInfo.zip || ''
        }));
        
      } catch (error: any) {
        console.error('Error fetching parent data:', error.message);
      } finally {
        setIsLoadingParentData(false);
      }
    };
    
    fetchParentData();
  }, [user?.id]);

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
      relationship: formData.relationship || null,
      phone: formData.phone || null,
      email: formData.email || null,
      address: formData.address || null,
      city: formData.city || null,
      state: formData.state || null,
      zip: formData.zip || null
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
                  <SelectItem value="mother">Mother</SelectItem>
                  <SelectItem value="father">Father</SelectItem>
                  <SelectItem value="guardian">Guardian</SelectItem>
                  <SelectItem value="grandparent">Grandparent</SelectItem>
                  <SelectItem value="other_family">Other Family Member</SelectItem>
                  <SelectItem value="caregiver">Caregiver</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {/* Contact Information - Pre-filled with parent data */}
            <div className="border-t pt-4 mt-4">
              <h3 className="text-lg font-medium mb-4">Contact Information</h3>
              <p className="text-sm text-muted-foreground mb-4">
                This information has been pre-filled with your account details. You can modify it if needed.
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input 
                    id="phone" 
                    placeholder="Phone number" 
                    value={formData.phone}
                    onChange={handleChange}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input 
                    id="email" 
                    type="email"
                    placeholder="Email address" 
                    value={formData.email}
                    onChange={handleChange}
                  />
                </div>
              </div>
              
              <div className="space-y-2 mt-4">
                <Label htmlFor="address">Address</Label>
                <Input 
                  id="address" 
                  placeholder="Street address" 
                  value={formData.address}
                  onChange={handleChange}
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="city">City</Label>
                  <Input 
                    id="city" 
                    placeholder="City" 
                    value={formData.city}
                    onChange={handleChange}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="state">State</Label>
                  <Input 
                    id="state" 
                    placeholder="State" 
                    value={formData.state}
                    onChange={handleChange}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="zip">ZIP Code</Label>
                  <Input 
                    id="zip" 
                    placeholder="ZIP Code" 
                    value={formData.zip}
                    onChange={handleChange}
                  />
                </div>
              </div>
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

// Add the missing functions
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
    relationship: formData.relationship || null,
    phone: formData.phone || null,
    email: formData.email || null,
    address: formData.address || null,
    city: formData.city || null,
    state: formData.state || null,
    zip: formData.zip || null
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
