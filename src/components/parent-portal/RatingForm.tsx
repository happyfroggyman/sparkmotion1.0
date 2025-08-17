import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Star } from 'lucide-react';

interface Student {
  id: string;
  first_name: string;
  last_name: string;
}

interface Class {
  id: string;
  name: string;
}

interface Instructor {
  id: string;
  first_name: string;
  last_name: string;
}

export function RatingForm() {
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<string>('');
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [selectedInstructor, setSelectedInstructor] = useState<string>('');
  const [feedback, setFeedback] = useState<string>('');
  const [satisfactionRating, setSatisfactionRating] = useState<number>(3);
  const [instructorRating, setInstructorRating] = useState<number>(3);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const { user, profile } = useAuth();
  const { toast } = useToast();

  // Fetch students and classes on component mount
  useEffect(() => {
    const fetchData = async () => {
      if (!profile?.id) return;
      
      setIsLoading(true);
      try {
        // Fetch parent's students
        const { data: studentsData, error: studentsError } = await supabase
          .from('students')
          .select('id, first_name, last_name')
          .eq('parent_id', profile.id);
          
        if (studentsError) throw studentsError;
        
        // Fetch gym's classes
        const { data: classesData, error: classesError } = await supabase
          .from('classes')
          .select('id, name')
          .eq('gym_id', profile.gym_id);
          
        if (classesError) throw classesError;
        
        // Fetch gym's instructors (staff)
        const { data: instructorsData, error: instructorsError } = await supabase
          .from('users')
          .select('id, first_name, last_name')
          .eq('gym_id', profile.gym_id)
          .eq('role', 'staff');
          
        if (instructorsError) throw instructorsError;
        
        setStudents(studentsData || []);
        setClasses(classesData || []);
        setInstructors(instructorsData || []);
      } catch (error: any) {
        console.error('Error fetching data:', error);
        toast({
          title: "Error",
          description: "Failed to load students and classes.",
          variant: "destructive"
        });
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchData();
  }, [profile?.id, profile?.gym_id, toast]);

  const handleSubmitRatings = async () => {
    if (!selectedStudent || !selectedInstructor) {
      toast({
        title: "Validation Error",
        description: "Please select a student and an instructor.",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);
    try {
      // Insert into staff_reviews table for staff reviews display
      const { error } = await supabase
        .from('staff_reviews')
        .insert({
          parent_id: user?.id,
          staff_id: selectedInstructor,
          gym_id: profile?.gym_id,
          rating: instructorRating,
          review_text: feedback.trim() || null,
          satisfaction_rating: satisfactionRating,
          feedback: feedback.trim() || null,
        });

      if (error) {
        if (error.code === '23505') { // Unique constraint violation
          toast({
            title: "Rating Already Exists",
            description: "You have already rated this student for this class. Please update your existing rating.",
            variant: "destructive"
          });
        } else {
          throw error;
        }
      } else {
        toast({
          title: "Success",
          description: "Your ratings have been submitted successfully!",
          variant: "default"
        });
        
        // Reset form
        setSelectedStudent('');
        setSelectedClass('');
        setSelectedInstructor('');
        setFeedback('');
        setSatisfactionRating(3);
        setInstructorRating(3);
      }
    } catch (error: any) {
      console.error('Error submitting ratings:', error);
      toast({
        title: "Error",
        description: "Failed to submit ratings. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStarRating = (rating: number, onRatingChange: (rating: number) => void) => {
    return (
      <div className="flex items-center space-x-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onRatingChange(star)}
            className="p-1 hover:scale-110 transition-transform"
          >
            <Star
              size={24}
              className={`${
                star <= rating
                  ? 'fill-yellow-400 text-yellow-400'
                  : 'text-gray-300 hover:text-yellow-300'
              } transition-colors`}
            />
          </button>
        ))}
        <span className="ml-2 text-sm text-muted-foreground">({rating}/5)</span>
      </div>
    );
  };

  if (isLoading) {
    return (
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Leave Ratings</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Loading...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle>Leave Ratings</CardTitle>
        <p className="text-sm text-muted-foreground">
          Share your feedback about your child's experience and instruction quality.
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Select Student *</label>
            <Select value={selectedStudent} onValueChange={setSelectedStudent}>
              <SelectTrigger>
                <SelectValue placeholder="Choose a student" />
              </SelectTrigger>
              <SelectContent>
                {students.map((student) => (
                  <SelectItem key={student.id} value={student.id}>
                    {student.first_name} {student.last_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
            <label className="text-sm font-medium">Select Class (Optional)</label>
            <Select value={selectedClass} onValueChange={setSelectedClass}>
              <SelectTrigger>
                <SelectValue placeholder="Choose a class (or leave blank for general feedback)" />
              </SelectTrigger>
              <SelectContent>
                {classes.map((cls) => (
                  <SelectItem key={cls.id} value={cls.id}>
                    {cls.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-6">
          <div className="space-y-3">
            <label className="text-sm font-medium">Student Satisfaction Rating</label>
            <p className="text-xs text-muted-foreground">How satisfied is your child with their experience?</p>
            {renderStarRating(satisfactionRating, setSatisfactionRating)}
          </div>
          
          <div className="space-y-3">
            <label className="text-sm font-medium">Instructor Rating</label>
            <p className="text-xs text-muted-foreground">How would you rate the instruction quality?</p>
            {renderStarRating(instructorRating, setInstructorRating)}
          </div>
          
          <div className="space-y-3">
            <label className="text-sm font-medium">Additional Feedback (Optional)</label>
            <p className="text-xs text-muted-foreground">Share any additional comments or feedback</p>
            <Textarea
              value={feedback}
              onChange={(e) => {
                if (e.target.value.length <= 2000) {
                  setFeedback(e.target.value);
                }
              }}
              placeholder="Add your comments here..."
              className="min-h-[100px] resize-none"
              maxLength={2000}
            />
            <div className="flex justify-between items-center">
              <p className="text-xs text-muted-foreground">
                {feedback.length}/2000 characters
              </p>
            </div>
          </div>
          
          <div className="space-y-3">
            <label className="text-sm font-medium">Select Instructor *</label>
            <p className="text-xs text-muted-foreground">Choose the instructor you want to rate</p>
            <Select value={selectedInstructor} onValueChange={setSelectedInstructor}>
              <SelectTrigger>
                <SelectValue placeholder="Choose an instructor (optional)" />
              </SelectTrigger>
              <SelectContent>
                {instructors.map((instructor) => (
                  <SelectItem key={instructor.id} value={instructor.id}>
                    {instructor.first_name} {instructor.last_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-4">
          <Button 
            onClick={handleSubmitRatings} 
            disabled={isSubmitting || !selectedStudent || !selectedInstructor}
            className="w-full md:w-auto"
          >
            {isSubmitting ? 'Submitting...' : 'Submit Ratings'}
          </Button>
          
          <p className="text-xs text-muted-foreground">
            *Note: Reviews are anonymous to instructors. They will not see your review or message.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}