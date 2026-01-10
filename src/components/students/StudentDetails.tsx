import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Label } from "@/components/ui/label"
import { Pencil, Plus, Target, UserPlus, Mail, User, Check, ChevronsUpDown, UserX, DollarSign, Edit, Percent, Trash2, Calendar, Clock, RotateCcw } from 'lucide-react';
import { Progress } from "@/components/ui/progress";
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { getSupabase } from '@/lib/supabaseClient';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { getInitials, getFullName, formatEventType, formatTimeTo12Hour, formatDateWithDayOfWeek } from '@/lib/utils';
import { StudentEditForm } from './StudentEditForm';
import { SkillsTrackingDialog } from './SkillsTrackingDialog';
import { ParentDetailsDialog } from './ParentDetailsDialog';
import { getAvailableClasses, enrollStudentInClass, getAvailableEventInstances, registerStudentForEventInstance } from '@/utils/enrollmentUtils';
import { formatCurrency } from '@/components/staff/StaffListUtils';
import { ApplyDiscountDialog } from './ApplyDiscountDialog';
import { DiscountBadge } from './DiscountBadge';
import { SubscriptionInfo } from './SubscriptionInfo';
import { getAvatarUrlWithFallback, handleAvatarError } from '@/utils/avatarUtils';

const supabase = getSupabase();

// Define types for Student
interface Student {
  id: string;
  first_name: string;
  last_name: string;
  gym_id: string;
  parent_id?: string;
  date_of_birth?: string;
  address?: string;
  email?: string;
  phone?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  medical_notes?: string;
  notes?: string;
  avatar_url?: string;
  created_at?: string;
  updated_at?: string;
  city?: string;
  state?: string;
  zip?: string;
  gender?: string;
  medical_info?: string;
  parent_name?: string;
  relationship?: string;
  skill_level?: string;
}

interface ParentUser {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role?: string;
}

interface AvailableParent {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: string;
}

// Schema for linking existing parent (no longer creating new accounts)
const parentLinkSchema = z.object({
  selectedParentId: z.string().min(1, { message: 'Please select a parent account' }),
});

type ParentLinkValues = z.infer<typeof parentLinkSchema>;

// Schema for creating new parent
const createParentSchema = z.object({
  firstName: z.string().min(1, { message: 'First name is required' }),
  lastName: z.string().min(1, { message: 'Last name is required' }),
  email: z.string().email({ message: 'Valid email is required' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters' }),
});

type CreateParentValues = z.infer<typeof createParentSchema>;

interface Instructor {
  id: string;
  first_name: string;
  last_name: string;
}

interface ClassEnrollment {
  id: string;
  discount_amount?: number;
  discount_type?: 'percentage' | 'fixed';
  discount_reason?: string;
  payment_plan?: string | null;
  payment_status?: string | null;
  stripe_subscription_id?: string | null;
  start_date?: string;
  end_date?: string | null;
  current_period_start?: string | null;
  current_period_end?: string | null;
  cancel_at_period_end?: boolean;
  will_renew?: boolean;
  class: {
    id: string;
    name: string;
    start_time: string;
    end_time: string;
    date: string;
    day_of_week?: string;
    instructor: string;
    instructor_details?: Instructor;
    price?: number;
  };
}

interface EventRegistration {
  id: string;
  attended: boolean | null;
  registration_date: string;
  notes: string | null;
  discount_amount?: number;
  discount_type?: 'percentage' | 'fixed';
  discount_reason?: string;
  event: {
    id: string;
    name: string;
    date: string;
    start_time: string;
    end_time: string;
    location: string;
    type: string;
    price?: number;
  };
}

interface Payment {
  id: string;
  amount: number;
  description: string;
  due_date: string | null;
  paid: boolean;
  created_at: string;
  batch_id: string | null;
  notes: string | null;
}

interface TuitionSummary {
  totalClassCosts: number;
  totalEventCosts: number;
  totalPaymentCharges: number;
  classDiscountTotal: number;
  eventDiscountTotal: number;
  totalDiscounts: number;
  grandTotal: number;
  classCount: number;
  eventCount: number;
  paymentCount: number;
}

const StudentDetails: React.FC = () => {
  const { studentId } = useParams<{ studentId: string }>();
  const [student, setStudent] = useState<Student | null>(null);
  const [parentUser, setParentUser] = useState<ParentUser | null>(null);
  const [classes, setClasses] = useState<ClassEnrollment[] | null>(null);
  const [events, setEvents] = useState<EventRegistration[] | null>(null);
  const [payments, setPayments] = useState<Payment[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isSkillsDialogOpen, setIsSkillsDialogOpen] = useState(false);
  const [enrollDialogOpen, setEnrollDialogOpen] = useState(false);
  const [registerDialogOpen, setRegisterDialogOpen] = useState(false);
  const [discountDialogOpen, setDiscountDialogOpen] = useState(false);
  const [selectedDiscountItem, setSelectedDiscountItem] = useState<{
    id: string;
    type: 'enrollment' | 'event_registration';
    name: string;
    price: number;
    existingDiscount?: { amount: number; type: string; reason: string; };
  } | null>(null);
  const [showAddParentDialog, setShowAddParentDialog] = useState(false);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedEvent, setSelectedEvent] = useState('');
  const [availableParents, setAvailableParents] = useState<AvailableParent[]>([]);
  const [selectedParentId, setSelectedParentId] = useState('');
  const [parentSearchOpen, setParentSearchOpen] = useState(false);
  const [isLoadingParents, setIsLoadingParents] = useState(false);
  const [showUnlinkDialog, setShowUnlinkDialog] = useState(false);
  const [showCreateParentDialog, setShowCreateParentDialog] = useState(false);
  const [isCreatingParent, setIsCreatingParent] = useState(false);
  const [showParentDetailsDialog, setShowParentDetailsDialog] = useState(false);
  const [paymentToDelete, setPaymentToDelete] = useState<Payment | null>(null);
  const { profile } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const gymId = profile?.gym_id;

  // Fetch attendance statistics
  const { data: attendanceStats } = useQuery({
    queryKey: ['student-attendance-stats', studentId],
    queryFn: async () => {
      // Get all attendance records for this student
      const { data: attendance, error: attendanceError } = await supabase
        .from('attendance')
        .select('id, status')
        .eq('student_id', studentId);
      
      if (attendanceError) {
        console.error('Error fetching attendance:', attendanceError);
      }
      
      // Get makeup classes for this student
      const { data: makeups, error: makeupsError } = await supabase
        .from('makeup_classes')
        .select('id, status')
        .eq('student_id', studentId);
      
      if (makeupsError) {
        console.error('Error fetching makeups:', makeupsError);
      }
      
      const total = attendance?.length || 0;
      const present = attendance?.filter(a => a.status === 'present').length || 0;
      const absent = attendance?.filter(a => a.status === 'absent').length || 0;
      const late = attendance?.filter(a => a.status === 'late').length || 0;
      const excused = attendance?.filter(a => a.status === 'excused').length || 0;
      
      return {
        total,
        present,
        absent,
        late,
        excused,
        attendanceRate: total > 0 ? Math.round((present / total) * 100) : 0,
        makeupsCompleted: makeups?.filter(m => m.status === 'completed').length || 0,
        makeupsAvailable: makeups?.filter(m => m.status === 'available').length || 0,
        makeupsScheduled: makeups?.filter(m => m.status === 'scheduled').length || 0,
      };
    },
    enabled: !!studentId
  });
  
  const parentLinkForm = useForm<ParentLinkValues>({
    resolver: zodResolver(parentLinkSchema),
    defaultValues: {
      selectedParentId: '',
    },
  });

  const createParentForm = useForm<CreateParentValues>({
    resolver: zodResolver(createParentSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      password: '',
    },
  });
  
  useEffect(() => {
    if (studentId) {
      fetchStudentDetails(studentId);
      fetchStudentClasses(studentId);
      fetchStudentEvents(studentId);
      fetchStudentPayments(studentId);
    }
  }, [studentId]);

  // Fetch available parents when dialog opens
  useEffect(() => {
    if (showAddParentDialog && gymId) {
      fetchAvailableParents();
    }
  }, [showAddParentDialog, gymId]);

  const fetchStudentDetails = async (studentId: string) => {
    setIsLoading(true);
    try {
      console.log('=== FETCHING STUDENT DETAILS ===', { studentId });
      const response = await supabase.from('students').select('*').eq('id', studentId).single();
      if (response.error) throw response.error;
      
      // Cast the data to Student type to ensure compatibility
      const studentData = response.data as Student;
      setStudent(studentData);
      console.log("Student data loaded:", studentData);
      
      // Fetch parent details if parent_id exists
      if (studentData.parent_id) {
        await fetchParentDetails(studentData.parent_id);
      } else {
        console.log("No parent_id found for student");
        setParentUser(null);
      }
    } catch (error) {
      console.error("Error fetching student details:", error);
      toast({
        title: "Error",
        description: "Failed to load student details.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchParentDetails = async (parentId: string) => {
    try {
      console.log('=== FETCHING PARENT DETAILS ===', { parentId });
      const { data: parent, error } = await supabase
        .from('users')
        .select('id, first_name, last_name, email, role')
        .eq('id', parentId)
        .eq('role', 'parent')
        .single();

      if (error) {
        console.error('Error fetching parent details:', error);
        console.log('Parent fetch error details:', { error, parentId });
        // If parent exists but is not a parent role, clear the parent info
        if (error.code === 'PGRST116') {
          console.log('Linked user is not a parent account');
        }
        setParentUser(null);
        return;
      }

      if (parent) {
        console.log('Parent details loaded:', parent);
        console.log('Parent role:', parent.role);
        setParentUser(parent as ParentUser);
      } else {
        console.log('No parent found with ID:', parentId);
        setParentUser(null);
      }
    } catch (error) {
      console.error('Error in fetchParentDetails:', error);
      setParentUser(null);
    }
  };

  const fetchStudentClasses = async (studentId: string) => {
    try {
      const response = await supabase
        .from('enrollments')
        .select('id, class_id, discount_amount, discount_type, discount_reason, payment_plan, payment_status, stripe_subscription_id, start_date, end_date, current_period_start, current_period_end, cancel_at_period_end, will_renew')
        .eq('student_id', studentId)
        .eq('active', true);
          
      if (response.error) throw response.error;
      
      const enrollmentData = response.data;
      console.log("Enrollment data:", enrollmentData);
      
      if (!enrollmentData || enrollmentData.length === 0) {
        setClasses([]);
        return;
      }
      
      // Get all class IDs to fetch class details
      const classIds = enrollmentData.map(enrollment => enrollment.class_id);
      
      // Fetch classes data
      const classesResponse = await supabase
        .from('classes')
        .select('id, name, start_time, end_time, date, day_of_week, instructor, price')
        .in('id', classIds);
          
      if (classesResponse.error) throw classesResponse.error;
      
      const classesData = classesResponse.data;
      console.log("Classes data:", classesData);
      
      // Get unique instructor IDs
      const instructorIds = [...new Set(classesData
        .map(cls => cls.instructor)
        .filter(id => id && id.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)))];
      
      // Fetch instructor details if there are valid UUIDs
      let instructorsData: any[] = [];
      if (instructorIds.length > 0) {
        const { data: instructors, error: instructorsError } = await supabase
          .from('users')
          .select('id, first_name, last_name')
          .in('id', instructorIds);
          
        if (instructorsError) throw instructorsError;
        
        instructorsData = instructors || [];
        console.log("Instructors data:", instructorsData);
      }
      
      // Map enrollment data to ClassEnrollment format
      const formattedClasses: ClassEnrollment[] = enrollmentData.map(enrollment => {
        const classData = classesData.find(c => c.id === enrollment.class_id);
        if (!classData) return null;
        
        // Find instructor details if applicable
        const instructorDetails = instructorsData.find(i => i.id === classData.instructor);
        
        console.log("Processing enrollment:", enrollment);
        console.log("Discount data:", {
          discount_amount: enrollment.discount_amount,
          discount_type: enrollment.discount_type,
          discount_reason: enrollment.discount_reason
        });
        
        return {
          id: enrollment.id,
          discount_amount: enrollment.discount_amount !== null && enrollment.discount_amount !== 0 ? enrollment.discount_amount : undefined,
          discount_type: enrollment.discount_type !== null ? enrollment.discount_type : undefined,
          discount_reason: enrollment.discount_reason !== null ? enrollment.discount_reason : undefined,
          payment_plan: enrollment.payment_plan,
          payment_status: enrollment.payment_status,
          stripe_subscription_id: enrollment.stripe_subscription_id,
          start_date: enrollment.start_date,
          end_date: enrollment.end_date,
          current_period_start: enrollment.current_period_start,
          current_period_end: enrollment.current_period_end,
          cancel_at_period_end: enrollment.cancel_at_period_end || false,
          will_renew: enrollment.will_renew !== false,
          class: {
            id: classData.id,
            name: classData.name,
            start_time: classData.start_time,
            end_time: classData.end_time,
            date: classData.date,
            instructor: classData.instructor,
            instructor_details: instructorDetails || undefined,
            price: classData.price || 0
          }
        };
      }).filter(Boolean) as ClassEnrollment[];
      
      setClasses(formattedClasses);
    } catch (error) {
      console.error("Error fetching student classes:", error);
      toast({
        title: "Error",
        description: "Failed to load student's classes.",
        variant: "destructive",
      });
    }
  };

  const fetchStudentEvents = async (studentId: string) => {
    try {
      // Get event registrations for the student
      const { data: registrations, error: registrationsError } = await supabase
        .from('event_registrations')
        .select('id, registration_date, attended, notes, event_instance_id, discount_amount, discount_type, discount_reason')
        .eq('student_id', studentId);
        
      if (registrationsError) throw registrationsError;
      
      if (!registrations || registrations.length === 0) {
        setEvents([]);
        return;
      }
      
      console.log("Event registrations:", registrations);
      
      // Get all event instance IDs
      const instanceIds = registrations.map(reg => reg.event_instance_id);
      
      // Fetch event instances with their associated event data
      const { data: instances, error: instancesError } = await supabase
        .from('event_instances')
        .select('id, date, start_time, end_time, event_id, events(id, name, location, type, price)')
        .in('id', instanceIds);
        
      if (instancesError) throw instancesError;
      console.log("Event instances:", instances);
      
      // Map the data to our EventRegistration format
      const formattedEvents: EventRegistration[] = registrations.map(registration => {
        const instance = instances.find(inst => inst.id === registration.event_instance_id);
        if (!instance) return null;
        
        console.log("Processing event registration:", registration);
        console.log("Event discount data:", {
          discount_amount: registration.discount_amount,
          discount_type: registration.discount_type,
          discount_reason: registration.discount_reason
        });
        
        return {
          id: registration.id,
          attended: registration.attended,
          registration_date: registration.registration_date,
          notes: registration.notes,
          discount_amount: registration.discount_amount !== null && registration.discount_amount !== 0 ? registration.discount_amount : undefined,
          discount_type: registration.discount_type !== null ? registration.discount_type : undefined,
          discount_reason: registration.discount_reason !== null ? registration.discount_reason : undefined,
          event: {
            id: instance.events.id,
            name: instance.events.name,
            date: instance.date,
            start_time: instance.start_time,
            end_time: instance.end_time,
            location: instance.events.location,
            type: instance.events.type,
            price: instance.events.price || 0
          }
        };
      }).filter(Boolean) as EventRegistration[];
      
      setEvents(formattedEvents);
      console.log("Formatted events:", formattedEvents);
    } catch (error) {
      console.error("Error fetching student events:", error);
      toast({
        title: "Error",
        description: "Failed to load student's events.",
        variant: "destructive",
      });
      setEvents([]);
    }
  };

  // Calculate age from date of birth
  const calculateAge = (dateOfBirth?: string): string => {
    if (!dateOfBirth) return 'N/A';
    
    const dob = new Date(dateOfBirth);
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
      age--;
    }
    
    return `${age} years`;
  };

  // Format date for display
  const formatDate = (dateString?: string): string => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toISOString().substring(0, 10);
  };

  // Helper function to get instructor name
  const getInstructorName = (enrollment: ClassEnrollment): string => {
    if (enrollment.class.instructor_details) {
      return `${enrollment.class.instructor_details.first_name} ${enrollment.class.instructor_details.last_name}`;
    }
    
    // If we don't have instructor details, display the raw value
    return enrollment.class.instructor || 'Unknown';
  };

  // Handle click on class row to navigate to class details
  const handleClassClick = (classId: string) => {
    navigate(`/classes/${classId}/students`);
  };

  // Handle click on event row to navigate to event details
  const handleEventClick = (eventId: string) => {
    navigate(`/events/${eventId}`);
  };

  // Handle edit button click
  const handleEditClick = () => {
    setIsEditDialogOpen(true);
  };

  // Handle skills button click
  const handleSkillsClick = () => {
    console.log('Skills button clicked, opening dialog...');
    setIsSkillsDialogOpen(true);
  };

  // Handle successful edit
  const handleEditSuccess = () => {
    setIsEditDialogOpen(false);
    if (studentId) {
      fetchStudentDetails(studentId); // Refresh student data
    }
  };

  // Handle edit cancel
  const handleEditCancel = () => {
    setIsEditDialogOpen(false);
  };

  const handleApplyDiscount = (
    itemId: string, 
    itemType: 'enrollment' | 'event_registration', 
    itemName: string, 
    originalPrice: number,
    existingDiscount?: { amount: number; type: string; reason: string; }
  ) => {
    setSelectedDiscountItem({
      id: itemId,
      type: itemType,
      name: itemName,
      price: originalPrice,
      existingDiscount
    });
    setDiscountDialogOpen(true);
  };

  const handleDiscountSuccess = () => {
    // Refresh student data to show updated discount information
    if (studentId) {
      fetchStudentClasses(studentId);
      fetchStudentEvents(studentId);
    }
    setDiscountDialogOpen(false);
    setSelectedDiscountItem(null);
  };

  const fetchStudentPayments = async (studentId: string) => {
    try {
      const { data, error } = await supabase
        .from('payments')
        .select('id, amount, description, due_date, paid, created_at, batch_id, notes')
        .eq('student_id', studentId)
        .eq('is_balance_charge', true)
        .order('created_at', { ascending: false });
        
      if (error) throw error;
      setPayments(data || []);
    } catch (error) {
      console.error("Error fetching student payments:", error);
      toast({
        title: "Error",
        description: "Failed to load student's charges.",
        variant: "destructive",
      });
    }
  };

  // Calculate tuition costs
  const calculateTuitionSummary = (): TuitionSummary => {
    let totalClassCosts = 0;
    let classDiscountTotal = 0;
    
    console.log("Calculating tuition with classes:", classes);
    
    if (classes) {
      classes.forEach(enrollment => {
        const originalPrice = enrollment.class.price || 0;
        totalClassCosts += originalPrice;
        
        console.log(`Class ${enrollment.class.name}:`);
        console.log(`  - Original price: ${originalPrice}`);
        console.log(`  - Discount amount: ${enrollment.discount_amount}`);
        console.log(`  - Discount type: ${enrollment.discount_type}`);
        
        // Calculate discount value
        if (enrollment.discount_amount && enrollment.discount_amount > 0 && enrollment.discount_type) {
          const discountValue = enrollment.discount_type === 'percentage' 
            ? originalPrice * (enrollment.discount_amount / 100)
            : Math.min(enrollment.discount_amount, originalPrice);
          classDiscountTotal += discountValue;
          console.log(`  - Discount value: ${discountValue}`);
        }
      });
    }

    let totalEventCosts = 0;
    let eventDiscountTotal = 0;
    
    console.log("Calculating tuition with events:", events);
    
    if (events) {
      events.forEach(registration => {
        const originalPrice = registration.event.price || 0;
        totalEventCosts += originalPrice;
        
        console.log(`Event ${registration.event.name}:`);
        console.log(`  - Original price: ${originalPrice}`);
        console.log(`  - Discount amount: ${registration.discount_amount}`);
        console.log(`  - Discount type: ${registration.discount_type}`);
        
        // Calculate discount value
        if (registration.discount_amount && registration.discount_amount > 0 && registration.discount_type) {
          const discountValue = registration.discount_type === 'percentage' 
            ? originalPrice * (registration.discount_amount / 100)
            : Math.min(registration.discount_amount, originalPrice);
          eventDiscountTotal += discountValue;
          console.log(`  - Discount value: ${discountValue}`);
        }
      });
    }
    
    // Calculate payment charges
    let totalPaymentCharges = 0;
    
    if (payments) {
      payments.forEach(payment => {
        // Only include unpaid charges in the total
        if (!payment.paid) {
          totalPaymentCharges += payment.amount;
        }
      });
    }
    
    const totalDiscounts = classDiscountTotal + eventDiscountTotal;
    const grandTotal = (totalClassCosts - classDiscountTotal) + (totalEventCosts - eventDiscountTotal) + totalPaymentCharges;
    
    console.log("Tuition Summary:");
    console.log(`  - Total class costs: ${totalClassCosts}`);
    console.log(`  - Class discounts: ${classDiscountTotal}`);
    console.log(`  - Total event costs: ${totalEventCosts}`);
    console.log(`  - Event discounts: ${eventDiscountTotal}`);
    console.log(`  - Total payment charges: ${totalPaymentCharges}`);
    console.log(`  - Grand total: ${grandTotal}`);
    
    return {
      totalClassCosts: totalClassCosts - classDiscountTotal,
      totalEventCosts: totalEventCosts - eventDiscountTotal,
      totalPaymentCharges,
      classDiscountTotal,
      eventDiscountTotal,
      totalDiscounts,
      grandTotal,
      classCount: classes?.length || 0,
      eventCount: events?.length || 0,
      paymentCount: payments?.filter(p => !p.paid).length || 0,
    };
  };

  // React Query hooks for fetching available classes and events
  const { data: availableClasses, isLoading: classesLoading } = useQuery({
    queryKey: ['available-classes', gymId],
    queryFn: () => getAvailableClasses(gymId!),
    enabled: enrollDialogOpen && !!gymId,
  });

  const { data: availableEventInstances, isLoading: eventsLoading } = useQuery({
    queryKey: ['available-event-instances', gymId],
    queryFn: () => getAvailableEventInstances(gymId!),
    enabled: registerDialogOpen && !!gymId,
  });

  // Mutation for enrolling student in class
  const enrollMutation = useMutation({
    mutationFn: () => enrollStudentInClass({
      student_id: studentId!,
      class_id: selectedClass,
      gym_id: gymId!,
      start_date: new Date().toISOString().split('T')[0],
      end_date: new Date(new Date().setMonth(new Date().getMonth() + 1)).toISOString().split('T')[0],
      active: true,
    }),
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Student enrolled in class successfully.',
      });
      setEnrollDialogOpen(false);
      setSelectedClass('');
      queryClient.invalidateQueries({ queryKey: ['student-enrollments', studentId] });
      // Refresh the classes data
      if (studentId) {
        fetchStudentClasses(studentId);
      }
    },
    onError: (error) => {
      console.error('Enrollment error:', error);
      toast({
        title: 'Error',
        description: 'Failed to enroll student. Please try again.',
        variant: 'destructive',
      });
    },
  });

  // Mutation for registering student for event
  const registerMutation = useMutation({
    mutationFn: () => registerStudentForEventInstance({
      student_id: studentId!,
      event_instance_id: selectedEvent, // This now holds event_instance_id
      registration_date: new Date().toISOString(),
    }),
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Student registered for event successfully.',
      });
      setRegisterDialogOpen(false);
      setSelectedEvent('');
      queryClient.invalidateQueries({ queryKey: ['student-registrations', studentId] });
      // Refresh the events data
      if (studentId) {
        fetchStudentEvents(studentId);
      }
    },
    onError: (error) => {
      console.error('Registration error:', error);
      toast({
        title: 'Error',
        description: 'Failed to register student. Please try again.',
        variant: 'destructive',
      });
    },
  });

  // Delete payment mutation
  const deletePaymentMutation = useMutation({
    mutationFn: async (paymentId: string) => {
      const { error } = await supabase
        .from('payments')
        .delete()
        .eq('id', paymentId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Additional charge deleted successfully.',
      });
      if (studentId) {
        fetchStudentPayments(studentId);
      }
      setPaymentToDelete(null);
    },
    onError: (error) => {
      console.error('Delete error:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete additional charge. Please try again.',
        variant: 'destructive',
      });
    },
  });

  // Handle payment deletion
  const handleDeletePayment = () => {
    if (paymentToDelete) {
      deletePaymentMutation.mutate(paymentToDelete.id);
    }
  };

  // Handle enrollment dialog
  const handleEnroll = () => {
    if (!selectedClass) {
      toast({
        title: 'Error',
        description: 'Please select a class.',
        variant: 'destructive',
      });
      return;
    }
    enrollMutation.mutate();
  };

  // Handle registration dialog
  const handleRegister = () => {
    if (!selectedEvent) {
      toast({
        title: 'Error',
        description: 'Please select an event.',
        variant: 'destructive',
      });
      return;
    }
    registerMutation.mutate();
  };

  // Fetch available parents from the same gym
  const fetchAvailableParents = async () => {
    if (!gymId) return;
    
    setIsLoadingParents(true);
    try {
      console.log('=== FETCHING AVAILABLE PARENTS ===', { gymId });
      const { data: parents, error } = await supabase
        .from('users')
        .select('id, first_name, last_name, email, role')
        .eq('gym_id', gymId)
        .eq('role', 'parent')
        .order('first_name');

      if (error) {
        console.error('Error fetching available parents:', error);
        toast({
          title: "Error",
          description: "Failed to load available parents.",
          variant: "destructive",
        });
        return;
      }

      console.log('Available parents loaded:', parents);
      setAvailableParents(parents || []);
    } catch (error) {
      console.error('Error in fetchAvailableParents:', error);
      toast({
        title: "Error",
        description: "An unexpected error occurred while loading parents.",
        variant: "destructive",
      });
    } finally {
      setIsLoadingParents(false);
    }
  };

  // Handle linking existing parent account
  const handleLinkParent = async (values: ParentLinkValues) => {
    if (!gymId || !student?.id) {
      toast({
        title: "Error",
        description: "No gym or student ID available.",
        variant: "destructive",
      });
      return;
    }

    if (!values.selectedParentId) {
      toast({
        title: "Error",
        description: "Please select a parent account.",
        variant: "destructive",
      });
      return;
    }

    try {
      console.log('=== LINKING PARENT ACCOUNT ===', { 
        studentId: student.id, 
        parentId: values.selectedParentId 
      });

      // Update student with parent_id
      const { error: updateError } = await supabase
        .from('students')
        .update({ parent_id: values.selectedParentId })
        .eq('id', student.id);

      if (updateError) {
        console.error('Error linking parent to student:', updateError);
        toast({
          title: "Error",
          description: "Failed to link parent to student.",
          variant: "destructive",
        });
        return;
      }

      console.log('Student updated with parent_id:', values.selectedParentId);

      // Find the selected parent from available parents
      const selectedParent = availableParents.find(p => p.id === values.selectedParentId);
      if (selectedParent) {
        const linkedParent: ParentUser = {
          id: selectedParent.id,
          first_name: selectedParent.first_name,
          last_name: selectedParent.last_name,
          email: selectedParent.email,
          role: selectedParent.role,
        };
        
        setParentUser(linkedParent);
      }

      setShowAddParentDialog(false);
      setSelectedParentId('');
      parentLinkForm.reset();

      toast({
        title: "Success",
        description: "Parent account linked successfully.",
      });

    } catch (error) {
      console.error('Error in handleLinkParent:', error);
      toast({
        title: "Error",
        description: "An unexpected error occurred while linking parent account.",
        variant: "destructive",
      });
    }
  };

  // Handle creating new parent account
  const handleCreateParent = async (values: CreateParentValues) => {
    if (!gymId || !student?.id) {
      toast({
        title: "Error",
        description: "No gym or student ID available.",
        variant: "destructive",
      });
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(values.email)) {
      toast({
        title: "Invalid Email",
        description: "Please enter a valid email address.",
        variant: "destructive",
      });
      return;
    }

    setIsCreatingParent(true);

    try {
      console.log('=== CREATING NEW PARENT ACCOUNT ===', { 
        email: values.email,
        firstName: values.firstName,
        lastName: values.lastName,
        gymId 
      });

      // Call the create_user edge function
      const { data, error } = await supabase.functions.invoke('create_user', {
        body: {
          email: values.email,
          password: values.password,
          first_name: values.firstName,
          last_name: values.lastName,
          role: 'parent',
          gym_id: gymId
        }
      });

      console.log('Edge function response:', { data, error });

      if (error) {
        console.error('Error creating parent user:', error);
        
        // Extract more specific error message
        let errorMessage = "Failed to create parent account.";
        
        if (error.message) {
          if (error.message.includes("email_exists") || error.message.includes("already been registered")) {
            errorMessage = `An account with email "${values.email}" already exists. Please use a different email address.`;
          } else {
            errorMessage = error.message;
          }
        }

        toast({
          title: "Error Creating Account",
          description: errorMessage,
          variant: "destructive",
        });
        return;
      }

      // Check if the response indicates an error (even with successful HTTP status)
      if (data?.error) {
        console.error('Edge function returned error:', data.error);
        
        let errorMessage = "Failed to create parent account.";
        if (data.error.includes("email_exists") || data.error.includes("already been registered")) {
          errorMessage = `An account with email "${values.email}" already exists. Please use a different email address.`;
        } else {
          errorMessage = data.error;
        }

        toast({
          title: "Error Creating Account",
          description: errorMessage,
          variant: "destructive",
        });
        return;
      }

      const newParentUserId = data?.userId;
      if (!newParentUserId) {
        console.error('No userId in response:', data);
        toast({
          title: "Error",
          description: "Failed to get new parent user ID from response.",
          variant: "destructive",
        });
        return;
      }

      console.log('New parent user created successfully with ID:', newParentUserId);

      // Link the new parent to the student
      const { error: updateError } = await supabase
        .from('students')
        .update({ parent_id: newParentUserId })
        .eq('id', student.id);

      if (updateError) {
        console.error('Error linking new parent to student:', updateError);
        toast({
          title: "Error",
          description: "Parent account created but failed to link to student.",
          variant: "destructive",
        });
        return;
      }

      console.log('Student updated with new parent_id:', newParentUserId);

      // Set the new parent user in state
      const newParentUser: ParentUser = {
        id: newParentUserId,
        first_name: values.firstName,
        last_name: values.lastName,
        email: values.email,
        role: 'parent',
      };
      
      setParentUser(newParentUser);
      setShowCreateParentDialog(false);
      createParentForm.reset();

      toast({
        title: "Success",
        description: "Parent account created and linked successfully.",
      });

    } catch (error) {
      console.error('Error in handleCreateParent:', error);
      toast({
        title: "Error",
        description: "An unexpected error occurred while creating parent account.",
        variant: "destructive",
      });
    } finally {
      setIsCreatingParent(false);
    }
  };

  // Handle unlinking parent account
  const handleUnlinkParent = async () => {
    if (!student?.id) {
      toast({
        title: "Error",
        description: "No student ID available.",
        variant: "destructive",
      });
      return;
    }

    try {
      console.log('=== UNLINKING PARENT ACCOUNT ===', { 
        studentId: student.id, 
        currentParentId: student.parent_id 
      });

      // Update student to remove parent_id
      const { error: updateError } = await supabase
        .from('students')
        .update({ parent_id: null })
        .eq('id', student.id);

      if (updateError) {
        console.error('Error unlinking parent from student:', updateError);
        toast({
          title: "Error",
          description: "Failed to unlink parent from student.",
          variant: "destructive",
        });
        return;
      }

      console.log('Student parent_id cleared successfully');

      // Clear parent user state
      setParentUser(null);
      setShowUnlinkDialog(false);

      toast({
        title: "Success",
        description: "Parent account unlinked successfully.",
      });

    } catch (error) {
      console.error('Error in handleUnlinkParent:', error);
      toast({
        title: "Error",
        description: "An unexpected error occurred while unlinking parent account.",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-bold">Student Details</h1>
          </div>
          <div className="text-center py-12">Loading student details...</div>
        </div>
      </DashboardLayout>
    );
  }

  if (!student) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-bold">Student Details</h1>
            <Button variant="outline" onClick={() => navigate('/students')}>Back</Button>
          </div>
          <Card>
            <CardContent className="pt-6">
              <p className="text-center">Student not found.</p>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">Student Details</h1>
          <Button variant="outline" onClick={() => navigate('/students')}>Back</Button>
        </div>
        
        {/* Personal Information Card */}
        <Card className="mb-6">
          <CardHeader className="flex flex-row justify-between items-start">
            <div>
              <CardTitle>Personal Information</CardTitle>
              <CardDescription>Basic details about the student</CardDescription>
            </div>
            <div className="flex gap-2">
              <Button 
                size="sm" 
                variant="ghost" 
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  console.log('=== SKILLS BUTTON CLICKED ===');
                  console.log('Current isSkillsDialogOpen state:', isSkillsDialogOpen);
                  console.log('Student ID:', studentId);
                  console.log('Student name:', student ? `${student.first_name} ${student.last_name}` : 'No student');
                  handleSkillsClick();
                  console.log('After handleSkillsClick, isSkillsDialogOpen should be true');
                }}
                style={{ pointerEvents: 'auto', cursor: 'pointer' }}
              >
                <Target className="h-4 w-4 mr-1" />
                Skills
              </Button>
              <Button size="sm" variant="ghost" onClick={handleEditClick}>
                <Pencil className="h-4 w-4 mr-1" />
                Edit
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-start mb-6">
              <Avatar className="h-20 w-20 mr-6">
                <AvatarImage 
                  src={getAvatarUrlWithFallback(student.avatar_url, `${student.first_name} ${student.last_name}`)} 
                  onError={(e) => handleAvatarError(e, `${student.first_name} ${student.last_name}`)}
                />
                <AvatarFallback>{getInitials(student.first_name, student.last_name)}</AvatarFallback>
              </Avatar>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-12 flex-1">
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">Full Name</p>
                  <p className="text-base">{getFullName(student.first_name, student.last_name)}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">Gender</p>
                  <p className="text-base">{student.gender || 'Not specified'}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">Date of Birth</p>
                  <p className="text-base">{formatDate(student.date_of_birth)}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">Age</p>
                  <p className="text-base">{calculateAge(student.date_of_birth)}</p>
                </div>
                {student.skill_level && (
                  <div className="col-span-2">
                    <Badge variant="secondary">{student.skill_level}</Badge>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
        
        {/* Contact Information Card */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Contact Information</CardTitle>
            <CardDescription>Contact details for the student</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-12">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Email</p>
                <p className="text-base">{student.email || 'Not provided'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Phone</p>
                <p className="text-base">{student.phone || 'Not provided'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Parent/Guardian (Basic Info)</p>
                <p className="text-base">{student.parent_name || 'Not provided'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Relationship</p>
                <p className="text-base">{student.relationship || 'Not provided'}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Parent Account Information Card */}
        <Card className="mb-6">
          <CardHeader>
            <div>
              <CardTitle>Parent Account Information</CardTitle>
              <CardDescription>Parent account details and management</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {parentUser ? (
              <div className="space-y-4">
                <div 
                  className="flex items-center space-x-4 cursor-pointer hover:bg-accent/50 p-3 rounded-lg transition-colors"
                  onClick={() => setShowParentDetailsDialog(true)}
                >
                  <Avatar className="h-12 w-12">
                    <AvatarFallback>
                      <User className="h-6 w-6" />
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">{parentUser.first_name} {parentUser.last_name}</p>
                    <div className="flex items-center text-sm text-muted-foreground">
                      <Mail className="h-4 w-4 mr-1" />
                      {parentUser.email}
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                    ✓ Account Linked
                  </Badge>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={() => setShowUnlinkDialog(true)}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200 hover:border-red-300 h-7 px-2 text-xs"
                  >
                    <UserX className="h-3 w-3 mr-1" />
                    Unlink
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center py-6">
                <User className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                <p className="text-muted-foreground mb-4">No parent account associated with this student</p>
                <p className="text-sm text-muted-foreground mb-4">
                  Create a parent account to enable online access, payments, and communication.
                </p>
                <Button onClick={() => setShowAddParentDialog(true)}>
                  <UserPlus className="h-4 w-4 mr-2" />
                  Link Parent Account
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
        
        {/* Address Card */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Address</CardTitle>
            <CardDescription>Student's address information</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-12">
              <div className="col-span-2">
                <p className="text-sm font-medium text-muted-foreground mb-1">Street Address</p>
                <p className="text-base">{student.address || 'Not provided'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">City</p>
                <p className="text-base">{student.city || 'Not provided'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">State</p>
                <p className="text-base">{student.state || 'Not provided'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">ZIP Code</p>
                <p className="text-base">{student.zip || 'Not provided'}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        {/* Attendance Summary Card */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Attendance Summary
            </CardTitle>
            <CardDescription>Overview of class attendance and makeup classes</CardDescription>
          </CardHeader>
          <CardContent>
            {attendanceStats ? (
              <div className="space-y-6">
                {/* Main Stats Grid */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  <div className="text-center p-4 rounded-lg bg-muted">
                    <p className="text-2xl font-bold">{attendanceStats.total}</p>
                    <p className="text-sm text-muted-foreground">Total Classes</p>
                  </div>
                  <div className="text-center p-4 rounded-lg bg-green-50 dark:bg-green-950">
                    <p className="text-2xl font-bold text-green-600 dark:text-green-400">{attendanceStats.present}</p>
                    <p className="text-sm text-green-600/80 dark:text-green-400/80">Present</p>
                  </div>
                  <div className="text-center p-4 rounded-lg bg-red-50 dark:bg-red-950">
                    <p className="text-2xl font-bold text-red-600 dark:text-red-400">{attendanceStats.absent}</p>
                    <p className="text-sm text-red-600/80 dark:text-red-400/80">Absent</p>
                  </div>
                  <div className="text-center p-4 rounded-lg bg-yellow-50 dark:bg-yellow-950">
                    <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">{attendanceStats.late}</p>
                    <p className="text-sm text-yellow-600/80 dark:text-yellow-400/80">Late</p>
                  </div>
                  <div className="text-center p-4 rounded-lg bg-blue-50 dark:bg-blue-950">
                    <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{attendanceStats.excused}</p>
                    <p className="text-sm text-blue-600/80 dark:text-blue-400/80">Excused</p>
                  </div>
                </div>

                {/* Attendance Rate */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <p className="text-sm font-medium">Attendance Rate</p>
                    <p className="text-sm font-bold">{attendanceStats.attendanceRate}%</p>
                  </div>
                  <Progress 
                    value={attendanceStats.attendanceRate} 
                    className="h-3"
                    indicatorClassName={
                      attendanceStats.attendanceRate >= 80 
                        ? "bg-green-500" 
                        : attendanceStats.attendanceRate >= 60 
                          ? "bg-yellow-500" 
                          : "bg-red-500"
                    }
                  />
                </div>

                {/* Makeup Classes Summary */}
                <div className="border rounded-lg p-4 bg-muted/30">
                  <div className="flex items-center gap-2 mb-3">
                    <RotateCcw className="h-4 w-4 text-muted-foreground" />
                    <p className="font-medium">Makeup Classes</p>
                  </div>
                  <div className="flex flex-wrap gap-4">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950 dark:text-orange-400 dark:border-orange-800">
                        {attendanceStats.makeupsAvailable} Available
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-400 dark:border-blue-800">
                        {attendanceStats.makeupsScheduled} Scheduled
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 dark:bg-green-950 dark:text-green-400 dark:border-green-800">
                        {attendanceStats.makeupsCompleted} Completed
                      </Badge>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-6 text-muted-foreground">
                <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>No attendance records yet</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Class Enrollments Card */}
        <Card className="mb-6">
          <CardHeader className="flex flex-row justify-between items-start">
            <div>
              <CardTitle>Class Enrollments</CardTitle>
              <CardDescription>Classes the student is registered for</CardDescription>
            </div>
            <Button size="sm" onClick={() => setEnrollDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-1" />
              Enroll in Class
            </Button>
          </CardHeader>
          <CardContent>
            {classes && classes.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Class Name</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>Instructor</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {classes.map((enrollment) => (
                    <TableRow 
                      key={enrollment.id}
                      onClick={() => handleClassClick(enrollment.class.id)}
                      className="cursor-pointer hover:bg-muted/50"
                    >
                      <TableCell>{enrollment.class.name}</TableCell>
                      <TableCell>
                        {formatDateWithDayOfWeek(
                          enrollment.class.date, 
                          false, // Don't use UTC for classes
                          enrollment.class.day_of_week // Use the explicit day_of_week if available
                        )}
                      </TableCell>
                      <TableCell>{`${formatTimeTo12Hour(enrollment.class.start_time)} - ${formatTimeTo12Hour(enrollment.class.end_time)}`}</TableCell>
                      <TableCell>{getInstructorName(enrollment)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p>No classes enrolled.</p>
            )}
          </CardContent>
        </Card>

        {/* Tuition Costs Card */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center">
              <DollarSign className="h-5 w-5 mr-2" />
              Tuition Costs
            </CardTitle>
            <CardDescription>Student's current class and event pricing with discount management</CardDescription>
          </CardHeader>
          <CardContent>
            {classes && events ? (
              (() => {
                const tuitionSummary = calculateTuitionSummary();
                
                if (tuitionSummary.classCount === 0 && tuitionSummary.eventCount === 0 && tuitionSummary.paymentCount === 0) {
                  return (
                    <div className="text-center py-8">
                      <DollarSign className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                      <p className="text-muted-foreground">No enrolled classes or events with pricing</p>
                    </div>
                  );
                }

                return (
                  <div className="space-y-6">
                    {/* Class Costs */}
                    {tuitionSummary.classCount > 0 && (
                      <div>
                        <h4 className="font-medium mb-3">Class Enrollments</h4>
                         <div className="space-y-3">
                          {classes?.map((enrollment) => {
                            const originalPrice = enrollment.class.price || 0;
                            const existingDiscount = enrollment.discount_amount && enrollment.discount_amount > 0 && enrollment.discount_type ? {
                              amount: enrollment.discount_amount,
                              type: enrollment.discount_type,
                              reason: enrollment.discount_reason || ''
                            } : undefined;
                            
                            return (
                              <div key={enrollment.id} className="p-3 bg-muted/30 rounded-lg space-y-3">
                                <div className="flex justify-between items-start">
                                  <div className="flex-1">
                                    <p className="font-medium">{enrollment.class.name}</p>
                                    <p className="text-sm text-muted-foreground">
                                      {formatTimeTo12Hour(enrollment.class.start_time)} - {formatTimeTo12Hour(enrollment.class.end_time)}
                                    </p>
                                    {existingDiscount && (
                                      <div className="mt-1">
                                        <DiscountBadge
                                          discountType={existingDiscount.type as 'percentage' | 'fixed'}
                                          discountAmount={existingDiscount.amount}
                                          originalPrice={originalPrice}
                                        />
                                      </div>
                                    )}
                                  </div>
                                  <div className="text-right">
                                    <p className="text-lg font-semibold">{formatCurrency(originalPrice)}</p>
                                    <p className="text-sm text-muted-foreground">per month</p>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleApplyDiscount(
                                        enrollment.id,
                                        'enrollment',
                                        enrollment.class.name,
                                        originalPrice,
                                        existingDiscount
                                      )}
                                      className="mt-2 h-7 text-xs px-2"
                                    >
                                      <Percent className="w-3 h-3 mr-1" />
                                      {existingDiscount ? 'Edit Discount' : 'Apply Discount'}
                                    </Button>
                                  </div>
                                </div>
                                
                                {/* Subscription Period Info */}
                                {(enrollment.stripe_subscription_id || enrollment.payment_plan) && (
                                  <SubscriptionInfo enrollment={enrollment} />
                                )}
                              </div>
                            );
                          })}
                        </div>
                        <div className="flex justify-between items-center pt-3 mt-3 border-t border-border font-medium">
                          <span>Classes Total ({tuitionSummary.classCount})</span>
                          <span>{formatCurrency(tuitionSummary.totalClassCosts)}</span>
                        </div>
                      </div>
                    )}

                    {/* Event Costs */}
                    {tuitionSummary.eventCount > 0 && (
                      <div>
                        <h4 className="font-medium mb-3">Event Registrations</h4>
                         <div className="space-y-3">
                          {events?.map((registration) => {
                            const originalPrice = registration.event.price || 0;
                            const existingDiscount = registration.discount_amount && registration.discount_amount > 0 && registration.discount_type ? {
                              amount: registration.discount_amount,
                              type: registration.discount_type,
                              reason: registration.discount_reason || ''
                            } : undefined;
                            
                            return (
                              <div key={registration.id} className="flex justify-between items-center p-3 bg-muted/30 rounded-lg">
                                <div className="flex-1">
                                  <p className="font-medium">{registration.event.name}</p>
                                  <p className="text-sm text-muted-foreground">
                                    {formatDateWithDayOfWeek(registration.event.date)} • {formatEventType(registration.event.type)}
                                  </p>
                                  {existingDiscount && (
                                    <div className="mt-1">
                                      <DiscountBadge
                                        discountType={existingDiscount.type as 'percentage' | 'fixed'}
                                        discountAmount={existingDiscount.amount}
                                        originalPrice={originalPrice}
                                      />
                                    </div>
                                  )}
                                </div>
                                <div className="text-right">
                                  <p className="text-lg font-semibold">{formatCurrency(originalPrice)}</p>
                                  <p className="text-sm text-muted-foreground">one-time</p>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleApplyDiscount(
                                      registration.id,
                                      'event_registration',
                                      registration.event.name,
                                      originalPrice,
                                      existingDiscount
                                    )}
                                    className="mt-2 h-7 text-xs px-2"
                                  >
                                    <Percent className="w-3 h-3 mr-1" />
                                    {existingDiscount ? 'Edit Discount' : 'Apply Discount'}
                                  </Button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        <div className="flex justify-between items-center pt-3 mt-3 border-t border-border font-medium">
                          <span>Events Total ({tuitionSummary.eventCount})</span>
                          <span>{formatCurrency(tuitionSummary.totalEventCosts)}</span>
                        </div>
                      </div>
                    )}

                    {/* Payment Charges Section */}
                    {tuitionSummary.paymentCount > 0 && (
                      <div>
                        <h4 className="font-medium mb-3">Additional Charges</h4>
                        <div className="space-y-3">
                          {payments?.filter(p => !p.paid).map((payment) => (
                            <div 
                              key={payment.id}
                              className="flex justify-between items-start p-3 bg-accent/30 rounded-lg"
                            >
                              <div className="flex-1">
                                <p className="font-medium">{payment.description}</p>
                                <div className="flex gap-4 text-sm text-muted-foreground mt-1">
                                  <span>Added: {new Date(payment.created_at).toLocaleDateString()}</span>
                                  {payment.due_date && (
                                    <span>Due: {new Date(payment.due_date).toLocaleDateString()}</span>
                                  )}
                                  {payment.batch_id && (
                                    <Badge variant="outline" className="text-xs ml-2">
                                      Mass Charge
                                    </Badge>
                                  )}
                                </div>
                                {payment.notes && (
                                  <p className="text-sm text-muted-foreground mt-1">
                                    {payment.notes}
                                  </p>
                                )}
                              </div>
                              <div className="flex items-center gap-2 ml-4">
                                <div className="flex flex-col items-end">
                                  <span className="font-medium">
                                    {formatCurrency(payment.amount)}
                                  </span>
                                  <Badge variant="secondary" className="mt-1">
                                    Unpaid
                                  </Badge>
                                </div>
                                {profile?.role === 'admin' && (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => setPaymentToDelete(payment)}
                                    className="h-8 w-8 text-destructive hover:text-destructive"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="flex justify-between items-center pt-3 mt-3 border-t border-border font-medium">
                          <span>Additional Charges ({tuitionSummary.paymentCount})</span>
                          <span>{formatCurrency(tuitionSummary.totalPaymentCharges)}</span>
                        </div>
                      </div>
                    )}

                    {/* Grand Total */}
                    <div className="bg-accent/50 p-4 rounded-lg">
                      <div className="flex justify-between items-center text-lg font-semibold">
                        <span>Total Tuition</span>
                        <span>{formatCurrency(tuitionSummary.grandTotal)}</span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        {tuitionSummary.classCount} class{tuitionSummary.classCount !== 1 ? 'es' : ''} + {tuitionSummary.eventCount} event{tuitionSummary.eventCount !== 1 ? 's' : ''}
                        {tuitionSummary.paymentCount > 0 && ` + ${tuitionSummary.paymentCount} charge${tuitionSummary.paymentCount !== 1 ? 's' : ''}`}
                      </p>
                    </div>
                  </div>
                );
              })()
            ) : (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                <span className="ml-2 text-muted-foreground">Loading tuition information...</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Event Registrations Card */}
        <Card className="mb-6">
          <CardHeader className="flex flex-row justify-between items-start">
            <div>
              <CardTitle>Event Registrations</CardTitle>
              <CardDescription>Events the student is registered for</CardDescription>
            </div>
            <Button size="sm" onClick={() => setRegisterDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-1" />
              Register for Event
            </Button>
          </CardHeader>
          <CardContent>
            {events && events.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Event Name</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {events.map((registration) => (
                    <TableRow 
                      key={registration.id}
                      onClick={() => handleEventClick(registration.event.id)}
                      className="cursor-pointer hover:bg-muted/50"
                    >
                      <TableCell>{registration.event.name}</TableCell>
                      <TableCell>{formatDateWithDayOfWeek(registration.event.date, true)}</TableCell>
                      <TableCell>{`${formatTimeTo12Hour(registration.event.start_time)} - ${formatTimeTo12Hour(registration.event.end_time)}`}</TableCell>
                      <TableCell>{registration.event.location}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{formatEventType(registration.event.type)}</Badge>
                      </TableCell>
                      <TableCell>
                        {registration.attended === true ? (
                          <Badge variant="default" className="bg-green-100 text-green-800">Attended</Badge>
                        ) : registration.attended === false ? (
                          <Badge variant="destructive" className="bg-red-100 text-red-800">Missed</Badge>
                        ) : (
                          <Badge variant="outline" className="bg-gray-100">Upcoming</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p>No events registered.</p>
            )}
          </CardContent>
        </Card>
        
        {/* Medical Information Card */}
        <Card>
          <CardHeader>
            <CardTitle>Medical Information</CardTitle>
            <CardDescription>Important health-related notes</CardDescription>
          </CardHeader>
          <CardContent>
            <p>{student.medical_notes || student.medical_info || 'No medical information provided.'}</p>
          </CardContent>
        </Card>

        {/* Skills Tracking Dialog */}
        {(() => {
          console.log('=== RENDERING SKILLS DIALOG ===', { 
            studentId, 
            studentName: student ? `${student.first_name} ${student.last_name}` : 'No student',
            isSkillsDialogOpen,
            student: !!student 
          });
          return null;
        })()}
        <SkillsTrackingDialog
          studentId={studentId!}
          studentName={student ? `${student.first_name} ${student.last_name}` : 'Unknown'}
          isOpen={isSkillsDialogOpen}
          onClose={() => {
            console.log('=== CLOSING SKILLS DIALOG ===');
            setIsSkillsDialogOpen(false);
          }}
        />

        {/* Edit Student Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Student Information</DialogTitle>
              <DialogDescription>
                Update {student.first_name} {student.last_name}'s information
              </DialogDescription>
            </DialogHeader>
            <StudentEditForm 
              student={student} 
              onSuccess={handleEditSuccess} 
              onCancel={handleEditCancel} 
            />
          </DialogContent>
        </Dialog>

        {/* Enroll in Class Dialog */}
        <Dialog open={enrollDialogOpen} onOpenChange={setEnrollDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Enroll in Class</DialogTitle>
              <DialogDescription>
                Select a class to enroll {student.first_name} {student.last_name}.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="class-select">Class</Label>
                {classesLoading ? (
                  <div className="text-sm text-muted-foreground">Loading classes...</div>
                ) : (
                  <Select value={selectedClass} onValueChange={setSelectedClass}>
                    <SelectTrigger id="class-select">
                      <SelectValue placeholder="Select a class" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableClasses?.map(cls => (
                        <SelectItem key={cls.id} value={cls.id}>
                          {cls.name} - {formatTimeTo12Hour(cls.start_time)} to {formatTimeTo12Hour(cls.end_time)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEnrollDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleEnroll} 
                disabled={enrollMutation.isPending || !selectedClass}
              >
                {enrollMutation.isPending ? 'Enrolling...' : 'Enroll'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Register for Event Dialog */}
        <Dialog open={registerDialogOpen} onOpenChange={setRegisterDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Register for Event</DialogTitle>
              <DialogDescription>
                Select an event to register {student.first_name} {student.last_name}.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="event-select">Event</Label>
                {eventsLoading ? (
                  <div className="text-sm text-muted-foreground">Loading events...</div>
                ) : (
                  <Select value={selectedEvent} onValueChange={setSelectedEvent}>
                    <SelectTrigger id="event-select">
                      <SelectValue placeholder="Select an event" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableEventInstances?.map(instance => (
                        <SelectItem key={instance.id} value={instance.id}>
                          {instance.events.name} - {formatDate(instance.date)} at {formatTimeTo12Hour(instance.start_time)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setRegisterDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleRegister} 
                disabled={registerMutation.isPending || !selectedEvent}
              >
                {registerMutation.isPending ? 'Registering...' : 'Register'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Link Parent Account Dialog */}
        <Dialog open={showAddParentDialog} onOpenChange={setShowAddParentDialog}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Link Parent Account</DialogTitle>
              <DialogDescription>
                Select an existing parent account to link with {student.first_name} {student.last_name}. 
                This will allow the parent to access the student portal and manage their child's activities.
              </DialogDescription>
            </DialogHeader>
            <Form {...parentLinkForm}>
              <form onSubmit={parentLinkForm.handleSubmit(handleLinkParent)} className="space-y-4">
                <FormField
                  control={parentLinkForm.control}
                  name="selectedParentId"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Select Parent Account</FormLabel>
                      <Popover open={parentSearchOpen} onOpenChange={setParentSearchOpen}>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              role="combobox"
                              className="w-full justify-between"
                              disabled={isLoadingParents}
                            >
                              {field.value
                                ? availableParents.find((parent) => parent.id === field.value)
                                  ? `${availableParents.find((parent) => parent.id === field.value)?.first_name} ${availableParents.find((parent) => parent.id === field.value)?.last_name} (${availableParents.find((parent) => parent.id === field.value)?.email})`
                                  : "Select parent account..."
                                : isLoadingParents 
                                  ? "Loading parents..." 
                                  : "Select parent account..."}
                              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-full p-0" align="start">
                          <Command>
                            <CommandInput placeholder="Search parent accounts..." />
                            <CommandList>
                              <CommandEmpty>
                                {isLoadingParents ? "Loading..." : "No parent accounts found."}
                              </CommandEmpty>
                              <CommandGroup>
                                <CommandItem
                                  onSelect={() => {
                                    setParentSearchOpen(false);
                                    setShowAddParentDialog(false);
                                    setShowCreateParentDialog(true);
                                  }}
                                  className="border-b border-border/50 mb-2 pb-2"
                                >
                                  <Plus className="mr-2 h-4 w-4" />
                                  <span className="font-medium text-primary">Create New Parent Account</span>
                                </CommandItem>
                                {availableParents.map((parent) => (
                                  <CommandItem
                                    key={parent.id}
                                    value={`${parent.first_name} ${parent.last_name} ${parent.email}`}
                                    onSelect={() => {
                                      field.onChange(parent.id);
                                      setSelectedParentId(parent.id);
                                      setParentSearchOpen(false);
                                    }}
                                  >
                                    <Check
                                      className={`mr-2 h-4 w-4 ${
                                        parent.id === field.value ? "opacity-100" : "opacity-0"
                                      }`}
                                    />
                                    <div className="flex flex-col">
                                      <span className="font-medium">
                                        {parent.first_name} {parent.last_name}
                                      </span>
                                      <span className="text-sm text-muted-foreground">
                                        {parent.email}
                                      </span>
                                    </div>
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                      {availableParents.length === 0 && !isLoadingParents && (
                        <p className="text-sm text-muted-foreground">
                          No parent accounts found in this gym. You may need to create parent accounts first.
                        </p>
                      )}
                    </FormItem>
                  )}
                />
                <DialogFooter className="flex flex-col sm:flex-row gap-2">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => {
                      setShowAddParentDialog(false);
                      setSelectedParentId('');
                      parentLinkForm.reset();
                    }}
                    className="w-full sm:w-auto"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={parentLinkForm.formState.isSubmitting || isLoadingParents}
                    className="w-full sm:w-auto"
                  >
                    {parentLinkForm.formState.isSubmitting ? 'Linking Account...' : 'Link Parent Account'}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Create Parent Account Dialog */}
        <Dialog open={showCreateParentDialog} onOpenChange={setShowCreateParentDialog}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Create New Parent Account</DialogTitle>
              <DialogDescription>
                Create a new parent account and automatically link it to {student?.first_name} {student?.last_name}.
              </DialogDescription>
            </DialogHeader>
            <Form {...createParentForm}>
              <form onSubmit={createParentForm.handleSubmit(handleCreateParent)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={createParentForm.control}
                    name="firstName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>First Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter first name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={createParentForm.control}
                    name="lastName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Last Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter last name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={createParentForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="Enter email address" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={createParentForm.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <Input type="password" placeholder="Enter password (min 6 characters)" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter className="flex flex-col sm:flex-row gap-2">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => {
                      setShowCreateParentDialog(false);
                      createParentForm.reset();
                    }}
                    className="w-full sm:w-auto"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={isCreatingParent}
                    className="w-full sm:w-auto"
                  >
                    {isCreatingParent ? 'Creating Account...' : 'Create & Link Account'}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Unlink Parent Confirmation Dialog */}
        <AlertDialog open={showUnlinkDialog} onOpenChange={setShowUnlinkDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Unlink Parent Account</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to unlink this parent account? The parent will lose access to this student's information and will no longer receive notifications or be able to make payments through their account.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction 
                onClick={handleUnlinkParent}
                className="bg-red-600 text-white hover:bg-red-700 focus:ring-red-500"
              >
                Yes, unlink
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Delete Payment Confirmation Dialog */}
        <AlertDialog open={!!paymentToDelete} onOpenChange={(open) => !open && setPaymentToDelete(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Additional Charge</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete this charge? This action cannot be undone.
                {paymentToDelete && (
                  <div className="mt-4 p-3 bg-accent/30 rounded-lg">
                    <p className="font-medium">{paymentToDelete.description}</p>
                    <p className="text-sm mt-1">Amount: {formatCurrency(paymentToDelete.amount)}</p>
                  </div>
                )}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deletePaymentMutation.isPending}>Cancel</AlertDialogCancel>
              <AlertDialogAction 
                onClick={handleDeletePayment}
                disabled={deletePaymentMutation.isPending}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {deletePaymentMutation.isPending ? 'Deleting...' : 'Delete'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Parent Details Dialog */}
        <ParentDetailsDialog
          parent={parentUser ? {
            id: parentUser.id,
            first_name: parentUser.first_name,
            last_name: parentUser.last_name,
            email: parentUser.email,
            avatar_url: '', // ParentUser doesn't have avatar_url
            created_at: '',
          } : null}
          isOpen={showParentDetailsDialog}
          onClose={() => setShowParentDetailsDialog(false)}
          gymId={gymId || ''}
        />

        {/* Apply Discount Dialog */}
        {selectedDiscountItem && (
          <ApplyDiscountDialog
            isOpen={discountDialogOpen}
            onClose={() => {
              setDiscountDialogOpen(false);
              setSelectedDiscountItem(null);
            }}
            onSuccess={handleDiscountSuccess}
            itemId={selectedDiscountItem.id}
            itemType={selectedDiscountItem.type}
            itemName={selectedDiscountItem.name}
            originalPrice={selectedDiscountItem.price}
            existingDiscount={selectedDiscountItem.existingDiscount}
          />
        )}
      </div>
    </DashboardLayout>
  );
};

export default StudentDetails;
