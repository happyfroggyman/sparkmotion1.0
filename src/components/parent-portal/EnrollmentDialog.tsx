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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { PaymentPlanSelector } from "./PaymentPlanSelector";
import { PaymentPlan, calculatePlanPrice } from "@/types/PaymentPlan";
import { parsePaymentPlans } from "@/types/Class";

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
    payment_plans?: any; // JSON from database
  } | null;
  onSuccess: () => void;
}

export function EnrollmentDialog({ isOpen, onClose, classInfo, onSuccess }: EnrollmentDialogProps) {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [students, setStudents] = useState<any[]>([]);
  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<PaymentPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Parse payment plans from class info, with fallback for classes that only have base price
  let paymentPlans = parsePaymentPlans(classInfo?.payment_plans);
  
  // Create complete fallback plan set if no plans exist but price is set
  if (paymentPlans.length === 0 && (classInfo?.price || 0) > 0) {
    const basePrice = classInfo?.price || 0;
    paymentPlans = [
      {
        id: 'default-monthly',
        frequency: 'monthly' as const,
        price: basePrice,
        is_default: true
      },
      {
        id: 'default-bimonthly',
        frequency: 'bi-monthly' as const,
        price: Math.round(basePrice * 2 * 0.95 * 100) / 100,
        discount_percentage: 5
      },
      {
        id: 'default-6months',
        frequency: '6_months' as const,
        price: Math.round(basePrice * 6 * 0.90 * 100) / 100,
        discount_percentage: 10
      },
      {
        id: 'default-yearly',
        frequency: 'yearly' as const,
        price: Math.round(basePrice * 12 * 0.80 * 100) / 100,
        discount_percentage: 20
      }
    ];
  }
  
  const hasPaymentPlans = paymentPlans.length > 0;

  useEffect(() => {
    if (isOpen && profile?.id) {
      fetchStudents();
      // Set default plan if available
      if (hasPaymentPlans) {
        const defaultPlan = paymentPlans.find(p => p.is_default) || paymentPlans[0];
        setSelectedPlan(defaultPlan);
      } else {
        setSelectedPlan(null);
      }
    }
  }, [isOpen, profile?.id, classInfo?.id]);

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
            .eq('active', true)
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

    // Check if subscription plan is selected
    const isSubscription = selectedPlan ? 
      (selectedPlan.frequency === 'monthly' || selectedPlan.frequency === 'bi-monthly') : false;

    // Subscriptions must be done one student at a time
    if (isSubscription && selectedStudents.length > 1) {
      toast({
        title: "One Student at a Time",
        description: "For subscription plans, please enroll one student at a time.",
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

      // Get auth token
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('No active session');
      }

      if (isSubscription) {
        // Use subscription flow for monthly/bi-monthly plans
        const { data, error } = await supabase.functions.invoke('create-class-subscription', {
          body: { 
            class_id: classInfo?.id,
            student_id: selectedStudents[0],
            payment_plan: selectedPlan?.frequency,
            gym_id: studentData?.gym_id
          },
          headers: {
            Authorization: `Bearer ${session.access_token}`
          }
        });

        if (error) throw error;
        
        if (!data?.url) {
          throw new Error('No checkout URL returned');
        }

        // Redirect to Stripe subscription checkout
        window.location.href = data.url;
      } else {
        // Use one-time payment flow for 6-month, yearly, or no plan
        const pricePerStudent = selectedPlan 
          ? calculatePlanPrice(selectedPlan, classInfo?.price || 0)
          : (classInfo?.price || 0);

        const items = selectedStudents.map(studentId => ({
          id: classInfo?.id,
          name: classInfo?.name,
          price: pricePerStudent,
          type: 'class',
          studentId: studentId,
          gym_id: studentData?.gym_id,
          payment_plan: selectedPlan?.frequency || null,
          is_subscription: false
        }));

        const { data, error } = await supabase.functions.invoke('create-checkout', {
          body: { items },
          headers: {
            Authorization: `Bearer ${session.access_token}`
          }
        });

        if (error) throw error;
        
        if (!data?.url) {
          throw new Error('No checkout URL returned');
        }

        // Redirect to Stripe checkout
        window.location.href = data.url;
      }
    } catch (error: any) {
      console.error('Error creating checkout:', error);
      toast({
        title: "Checkout Failed",
        description: error.message || "Failed to create checkout session",
        variant: "destructive"
      });
      setSubmitting(false);
    }
  };

  // Calculate total cost
  const getPricePerStudent = () => {
    if (selectedPlan) {
      return calculatePlanPrice(selectedPlan, classInfo?.price || 0);
    }
    return classInfo?.price || 0;
  };

  const totalCost = selectedStudents.length * getPricePerStudent();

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

        {/* Payment Plan Selection */}
        {!loading && students.length > 0 && hasPaymentPlans && (
          <div className="border-t pt-4">
            <PaymentPlanSelector
              plans={paymentPlans}
              selectedPlanId={selectedPlan?.id || null}
              onSelect={setSelectedPlan}
              baseMonthlyPrice={classInfo?.price || 0}
            />
          </div>
        )}

        <DialogFooter className="flex-col sm:flex-row gap-4">
          <div className="flex-1 text-left">
            <p className="text-sm text-muted-foreground">Total Cost</p>
            <p className="text-2xl font-bold">${totalCost.toFixed(2)}</p>
            {selectedPlan && (
              <p className="text-xs text-muted-foreground">
                {selectedPlan.frequency === 'monthly' || selectedPlan.frequency === 'bi-monthly' 
                  ? 'Recurring payment' 
                  : 'One-time payment'}
              </p>
            )}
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
