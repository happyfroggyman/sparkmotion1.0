// ZNE - 08/30/2025
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ParentDashboard } from "@/components/parent-portal/ParentDashboard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { EnrollmentManager } from "@/components/parent-portal/EnrollmentManager";
import { PaymentManager } from "@/components/parent-portal/PaymentManager";
import { SkillProgress } from "@/components/parent-portal/SkillProgress";
import { ProfileManager } from "@/components/parent-portal/ProfileManager";
import { ClassesTab } from "@/components/parent-portal/ClassesTab";
import { StudentsTab } from "@/components/parent-portal/StudentsTab";
import { RatingForm } from "@/components/parent-portal/RatingForm";
import { SettingsManager } from "@/components/parent-portal/SettingsManager";
import { useState, useEffect, useRef } from "react";
import { Helmet } from "react-helmet";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";
import { useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { getSupabase } from "@/lib/supabaseClient";
import { useToast } from "@/hooks/use-toast";
import { CartProvider } from "@/contexts/CartContext";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { CheckCircle } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";

// Define the enrollment type
interface Enrollment {
  id: string;
  className: string;
  student: string;
  schedule: string;
  startDate: string;
  endDate: string;
  status: string;
}

export default function ParentPortal() {
  const { user, profile, gymData, loading: authLoading, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(false);
  const [gymName, setGymName] = useState<string>('Loading gym...');
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const checkoutSuccessRef = useRef(location.state?.checkoutSuccess || false);
  const paymentSuccessRef = useRef(searchParams.get('success') === 'true');
  const isMobile = useIsMobile();
  
  const supabaseClient = getSupabase();
  
  // Use useRef to track if we've shown the toast already
  const hasShownToastRef = useRef(false);

  // Enhanced gym name fetching with metadata priority
  useEffect(() => {
    const fetchGymName = async () => {
      if (!profile?.gym_id) {
        console.warn('ParentPortal: No gym_id found in profile, using default');
        setGymName('Gym Name Unavailable');
        return;
      }

      // Priority 1: Use gym_name from user metadata
      const metadataGymName = user?.user_metadata?.gym_name;
      if (metadataGymName && metadataGymName !== 'Unknown Gym') {
        console.log('ParentPortal: Using gym_name from metadata:', metadataGymName);
        setGymName(metadataGymName);
        return;
      }

      // Priority 2: Use existing gymData if available and not "Unknown Gym"
      if (gymData?.name && gymData.name !== 'Unknown Gym') {
        console.log('ParentPortal: Using gym_name from gymData:', gymData.name);
        setGymName(gymData.name);
        return;
      }

      // Priority 3: Call edge function to bypass RLS restrictions
      console.log('ParentPortal: Calling edge function to fetch gym data for gym_id:', profile.gym_id);
      try {
        const { data, error } = await supabaseClient.functions.invoke('get-gym-info', {
          body: { gym_id: profile.gym_id }
        });

        if (error) {
          console.error('ParentPortal: Edge function error:', error);
          setGymName('SparkMotion Gym');
          return;
        }

        if (data?.gym_name) {
          console.log('ParentPortal: Gym data fetched via edge function:', data.gym_name);
          setGymName(data.gym_name);
          return;
        }

        // Fallback: Direct database fetch with enhanced logging
        console.log('ParentPortal: Fallback to direct database fetch for gym_id:', profile.gym_id);
        const { data: gymData, error: dbError } = await supabaseClient
          .from('gyms')
          .select('name, id')
          .eq('id', profile.gym_id)
          .single();

        if (dbError) {
          console.error('ParentPortal: Database error:', dbError.message, dbError.details, dbError.code);
          setGymName('SparkMotion Gym'); // Generic fallback name
        } else if (gymData?.name) {
          console.log('ParentPortal: Gym data fetched successfully:', gymData);
          setGymName(gymData.name);
        } else {
          console.warn('ParentPortal: No gym name returned, using fallback');
          setGymName('SparkMotion Gym');
        }
      } catch (error) {
        console.error('ParentPortal: Exception during gym fetch:', error);
        setGymName('SparkMotion Gym'); // Generic fallback
      }
    };

    if (!authLoading && profile?.gym_id) {
      fetchGymName();
    }
  }, [profile?.gym_id, user?.user_metadata?.gym_name, gymData?.name, authLoading, supabaseClient]);

  // Handle tab navigation from URL parameters
  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab && ['dashboard', 'enrollment', 'classes', 'students', 'payments', 'progress', 'profile', 'settings'].includes(tab)) {
      setActiveTab(tab);
    }
  }, [searchParams]);

  // Check if returning from checkout with success message
  useEffect(() => {
    // Check for success parameter from Stripe redirect
    if (paymentSuccessRef.current && !hasShownToastRef.current) {
      hasShownToastRef.current = true;
      
      // Show success toast
      toast({
        title: "Payment Successful",
        description: "Thank you for your payment! Your enrollment has been processed.",
        variant: "default",
      });
      
      // Clear the URL parameter without reloading the page
      navigate('/parent-portal', { replace: true });
    } 
    // Check for success from direct navigation
    else if (checkoutSuccessRef.current && !hasShownToastRef.current) {
      hasShownToastRef.current = true;
      
      // Show success toast
      toast({
        title: "Enrollment Successful",
        description: "Thank you for your enrollment!",
      });
      
      // Clear the state to prevent showing the message again on refresh
      window.history.replaceState({}, document.title);
    }
  }, [toast, navigate]);


  // Fetch enrollments for the parent's students
  useEffect(() => {
    const fetchEnrollments = async () => {
      if (!profile?.id) return;
      
      setLoading(true);
      try {
        // First, get all students associated with this parent
        const { data: students, error: studentError } = await supabase
          .from('students')
          .select('id, first_name, last_name')
          .eq('parent_id', profile.id);
          
        if (studentError) throw studentError;
        
        if (students && students.length > 0) {
          // Now get all enrollments for these students
          const studentIds = students.map(student => student.id);
          
          // Use a different approach to join the tables
          const { data: enrollmentData, error: enrollmentError } = await supabase
            .from('enrollments')
            .select(`
              id, 
              start_date,
              end_date,
              student_id,
              class_id
            `)
            .in('student_id', studentIds);
            
          if (enrollmentError) throw enrollmentError;
          
          // Fetch class details separately
          const classIds = enrollmentData.map(enrollment => enrollment.class_id);
          
          const { data: classesData, error: classesError } = await supabase
            .from('classes')
            .select(`
              id,
              name,
              day_of_week,
              start_time,
              end_time
            `)
            .in('id', classIds);
            
          if (classesError) throw classesError;
          
          // Create a map of class details for easy lookup
          const classMap = {};
          classesData.forEach(cls => {
            classMap[cls.id] = cls;
          });
          
          // Transform the data into the format we need
          const formattedEnrollments = enrollmentData.map(enrollment => {
            // Find the student for this enrollment
            const student = students.find(s => s.id === enrollment.student_id);
            const studentName = student ? `${student.first_name} ${student.last_name}` : 'Unknown Student';
            
            // Find the class details
            const classDetails = classMap[enrollment.class_id];
            
            // Format the class schedule
            const schedule = classDetails?.day_of_week ? 
              `${classDetails.day_of_week}s, ${formatTime(classDetails.start_time)} - ${formatTime(classDetails.end_time)}` : 
              'Schedule not available';
            
            return {
              id: enrollment.id,
              className: classDetails?.name || 'Unknown Class',
              student: studentName,
              schedule,
              startDate: formatDate(enrollment.start_date),
              endDate: enrollment.end_date ? formatDate(enrollment.end_date) : 'Ongoing',
              status: isEnrollmentActive(enrollment.end_date) ? 'active' : 'inactive'
            };
          });
          
          setEnrollments(formattedEnrollments);
        } else {
          setEnrollments([]);
        }
      } catch (error: any) {
        console.error('Error fetching enrollments:', error.message);
        toast({
          title: "Error",
          description: "Failed to fetch enrollments. Please try again.",
          variant: "destructive"
        });
        setEnrollments([]);
      } finally {
        setLoading(false);
      }
    };
    
    fetchEnrollments();
  }, [profile?.id, toast]);
  
  // Helper function to check if enrollment is active based on end date
  const isEnrollmentActive = (endDate: string | null) => {
    if (!endDate) return true; // If no end date, consider it active
    const today = new Date();
    const end = new Date(endDate);
    return end >= today;
  };
  
  // Helper function to format dates
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  };
  
  // Helper function to format time
  const formatTime = (timeString: string) => {
    if (!timeString) return '';
    
    // Parse the time string (HH:MM:SS)
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours, 10);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12; // Convert 0 to 12 for 12 AM
    
    return `${hour12}:${minutes} ${ampm}`;
  };

  const handleLogout = async () => {
    try {
      await signOut();
      // No need for manual navigation or toast, signOut handles this
    } catch (error) {
      console.error("Error logging out:", error);
      toast({
        title: "Error",
        description: "Failed to log out. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Add a function to handle tab navigation from dashboard
  const handleTabNavigation = (tabValue: string) => {
    console.log(`Navigating to tab: ${tabValue}`);
    setActiveTab(tabValue);
  };

  return (
    <CartProvider>
      <DashboardLayout>
        <Helmet>
          <title>Parent Portal | SparkMotion</title>
        </Helmet>
        
          <div className="space-y-6">
           <div className="flex justify-between items-start">
             <div className="flex flex-col">
               <h1 className="text-3xl font-bold tracking-tight">Parent Portal</h1>
               <p className="text-sm text-muted-foreground">
                 {gymName}
               </p>
               <p className="text-muted-foreground mt-2">
                 Manage enrollments, track progress, and handle payments for your children.
               </p>
             </div>
             <Button variant="outline" onClick={handleLogout} className="flex items-center gap-2 mt-1">
               <LogOut size={16} />
               <span>Logout</span>
             </Button>
           </div>

          {paymentSuccessRef.current && (
            <Alert className="bg-green-50 border-green-200">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertTitle className="text-green-800">Payment Successful</AlertTitle>
              <AlertDescription className="text-green-700">
                Thank you for your payment! Your enrollment has been processed successfully.
              </AlertDescription>
            </Alert>
          )}

          <Tabs defaultValue="dashboard" value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className={`${isMobile ? 'flex flex-col h-auto space-x-0 space-y-1 p-1' : 'grid grid-cols-8'} md:w-fit w-full`}>
              <TabsTrigger value="dashboard" className={isMobile ? 'w-full justify-start' : ''}>Dashboard</TabsTrigger>
              <TabsTrigger value="enrollment" className={isMobile ? 'w-full justify-start' : ''}>Enrollment</TabsTrigger>
              <TabsTrigger value="classes" className={isMobile ? 'w-full justify-start' : ''}>Classes / Events</TabsTrigger>
              <TabsTrigger value="students" className={isMobile ? 'w-full justify-start' : ''}>Your Students</TabsTrigger>
              <TabsTrigger value="payments" className={isMobile ? 'w-full justify-start' : ''}>Payments</TabsTrigger>
              <TabsTrigger value="progress" className={isMobile ? 'w-full justify-start' : ''}>Progress</TabsTrigger>
              <TabsTrigger value="profile" className={isMobile ? 'w-full justify-start' : ''}>Profile</TabsTrigger>
              <TabsTrigger value="settings" className={isMobile ? 'w-full justify-start' : ''}>Settings</TabsTrigger>
            </TabsList>
            
            <Card className="mt-6">
              <TabsContent value="dashboard" className="p-4 md:p-6">
                <ParentDashboard onNavigateToTab={handleTabNavigation} />
              </TabsContent>
              
              <TabsContent value="enrollment" className="p-4 md:p-6">
                <EnrollmentManager />
              </TabsContent>
              
              <TabsContent value="classes" className="p-4 md:p-6">
                <ClassesTab />
              </TabsContent>

              <TabsContent value="students" className="p-4 md:p-6">
                <StudentsTab />
              </TabsContent>
              
              <TabsContent value="payments" className="p-4 md:p-6">
                <PaymentManager />
              </TabsContent>
              
              <TabsContent value="progress" className="p-4 md:p-6">
                <SkillProgress />
                <RatingForm />
              </TabsContent>
              
              <TabsContent value="profile" className="p-4 md:p-6">
                <ProfileManager />
              </TabsContent>
              
              <TabsContent value="settings" className="p-4 md:p-6">
                <SettingsManager />
              </TabsContent>
            </Card>
          </Tabs>
        </div>
      </DashboardLayout>
    </CartProvider>
  );
}
