import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle2, AlertCircle } from "lucide-react";

interface EnrollmentDialogProps {
  isOpen: boolean;
  onClose: () => void;
  classInfo: {
    id: string;
    name: string;
    price: number;
    schedule: string;
    minAge?: number;
    maxAge?: number;
  } | null;
  onSuccess: () => void;
}

export function EnrollmentDialog({ isOpen, onClose, classInfo, onSuccess }: EnrollmentDialogProps) {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [students, setStudents] = useState<any[]>([]);
  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && profile?.id) {
      fetchStudents();
    }
  }, [isOpen, profile?.id]);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      // Fetch all students
      const { data: studentsData, error } = await supabase
        .from('students')
        .select('*')
        .eq('parent_id', profile?.id);

      if (error) throw error;

      // Check which students are already enrolled
      const studentsWithStatus = await Promise.all(
        (studentsData || []).map(async (student) => {
          const { data: enrollment } = await supabase
            .from('enrollments')
            .select('id')
            .eq('student_id', student.id)
            .eq('class_id', classInfo?.id)
            .maybeSingle();

          // Check if student meets age requirements
          let isEligible = true;
          let eligibilityReason = '';

          if (student.date_of_birth && (classInfo?.minAge || classInfo?.maxAge)) {
            const age = calculateAge(student.date_of_birth);
            if (classInfo.minAge && age < classInfo.minAge) {
              isEligible = false;
              eligibilityReason = `Too young (${age} years old, requires ${classInfo.minAge}+)`;
            } else if (classInfo.maxAge && age > classInfo.maxAge) {
              isEligible = false;
              eligibilityReason = `Age exceeds maximum (${age} years old, max ${classInfo.maxAge})`;
            }
          }

          return {
            ...student,
            isEnrolled: !!enrollment,
            isEligible,
            eligibilityReason
          };
        })
      );

      setStudents(studentsWithStatus);
    } catch (error) {
      console.error('Error fetching students:', error);
      toast({
        title: "Error",
        description: "Failed to load students",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const calculateAge = (dateOfBirth: string) => {
    const dob = new Date(dateOfBirth);
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
      age--;
    }
    return age;
  };

  const toggleStudent = (studentId: string) => {
    setSelectedStudents(prev =>
      prev.includes(studentId)
        ? prev.filter(id => id !== studentId)
        : [...prev, studentId]
    );
  };

  const handleConfirmEnrollment = async () => {
    if (selectedStudents.length === 0) {
      toast({
        title: "No students selected",
        description: "Please select at least one student to enroll",
        variant: "destructive"
      });
      return;
    }

    setSubmitting(true);
    try {
      // Get gym_id from the first student
      const { data: studentData } = await supabase
        .from('students')
        .select('gym_id')
        .eq('id', selectedStudents[0])
        .single();

      // Create enrollments
      const enrollments = selectedStudents.map(studentId => ({
        student_id: studentId,
        class_id: classInfo?.id,
        gym_id: studentData?.gym_id,
        start_date: new Date().toISOString().split('T')[0],
        end_date: null
      }));

      const { error } = await supabase
        .from('enrollments')
        .insert(enrollments);

      if (error) throw error;

      toast({
        title: "Enrollment Successful!",
        description: `${selectedStudents.length} ${selectedStudents.length === 1 ? 'student has' : 'students have'} been enrolled in ${classInfo?.name}`
      });

      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Error enrolling students:', error);
      toast({
        title: "Enrollment Failed",
        description: error.message || "Failed to enroll students",
        variant: "destructive"
      });
    } finally {
      setSubmitting(false);
    }
  };

  const totalCost = selectedStudents.length * (classInfo?.price || 0);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Enroll in {classInfo?.name}</DialogTitle>
          <DialogDescription>
            Select which children you'd like to enroll in this class
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="py-8 text-center text-muted-foreground">Loading students...</div>
        ) : students.length === 0 ? (
          <div className="py-8 text-center">
            <AlertCircle className="h-12 w-12 mx-auto mb-3 text-muted-foreground" />
            <p className="text-muted-foreground">No students registered yet</p>
          </div>
        ) : (
          <div className="space-y-3 max-h-[400px] overflow-y-auto">
            {students.map((student) => (
              <div
                key={student.id}
                className={`flex items-center gap-4 p-4 rounded-lg border-2 transition-all ${
                  student.isEnrolled
                    ? 'bg-secondary/50 border-secondary cursor-not-allowed'
                    : !student.isEligible
                    ? 'bg-destructive/10 border-destructive/30 cursor-not-allowed'
                    : selectedStudents.includes(student.id)
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-primary/50 cursor-pointer'
                }`}
                onClick={() => {
                  if (!student.isEnrolled && student.isEligible) {
                    toggleStudent(student.id);
                  }
                }}
              >
                <Checkbox
                  checked={selectedStudents.includes(student.id)}
                  disabled={student.isEnrolled || !student.isEligible}
                  onCheckedChange={() => {
                    if (!student.isEnrolled && student.isEligible) {
                      toggleStudent(student.id);
                    }
                  }}
                />

                <Avatar className="h-12 w-12">
                  <AvatarImage src={student.avatar_url} />
                  <AvatarFallback>
                    {student.first_name.charAt(0)}{student.last_name.charAt(0)}
                  </AvatarFallback>
                </Avatar>

                <div className="flex-1">
                  <div className="font-medium">
                    {student.first_name} {student.last_name}
                  </div>
                  {student.isEnrolled ? (
                    <Badge variant="secondary" className="mt-1">
                      <CheckCircle2 className="h-3 w-3 mr-1" />
                      Already Enrolled
                    </Badge>
                  ) : !student.isEligible ? (
                    <Badge variant="destructive" className="mt-1">
                      <AlertCircle className="h-3 w-3 mr-1" />
                      {student.eligibilityReason}
                    </Badge>
                  ) : student.skill_level ? (
                    <Badge variant="outline" className="mt-1">{student.skill_level}</Badge>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}

        <DialogFooter className="flex-col sm:flex-row gap-4">
          <div className="flex-1 text-left">
            <p className="text-sm text-muted-foreground">Total Cost</p>
            <p className="text-2xl font-bold">${totalCost.toFixed(2)}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button
              onClick={handleConfirmEnrollment}
              disabled={selectedStudents.length === 0 || submitting}
            >
              {submitting ? 'Enrolling...' : `Confirm Enrollment`}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
