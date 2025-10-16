// ZNE - 08/30/2025
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { FamilyHub } from "@/components/parent-portal/FamilyHub";
import { ParentDashboard } from "@/components/parent-portal/ParentDashboard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { EnrollmentManager } from "@/components/parent-portal/EnrollmentManager";
import { PaymentManager } from "@/components/parent-portal/PaymentManager";
import { SkillProgress } from "@/components/parent-portal/SkillProgress";
import { ProfileManager } from "@/components/parent-portal/ProfileManager";
import { ClassesTab } from "@/components/parent-portal/ClassesTab";
import { StudentsTab } from "@/components/parent-portal/StudentsTab";
import { EnrollmentsTab } from "@/components/parent-portal/EnrollmentsTab";
import { RatingForm } from "@/components/parent-portal/RatingForm";
import { SettingsManager } from "@/components/parent-portal/SettingsManager";
import { useState, useEffect, useRef } from "react";
import { Helmet } from "react-helmet";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { LogOut, Users, UserCircle, TrendingUp, Baby, BookOpen, CreditCard } from "lucide-react";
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
  const [activeTab, setActiveTab] = useState("family");
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(false);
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


  // Handle tab navigation from URL parameters
  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab && ['dashboard', 'enrollment', 'classes', 'students', 'payments', 'progress', 'profile', 'settings'].includes(tab)) {
      setActiveTab(tab);
    }
  }, [searchParams]);

  // Check if returning from checkout with success message
  useEffect(() => {
    const processPaymentSuccess = async () => {
      const sessionId = searchParams.get('session_id');
      
      // Check for success parameter from Stripe redirect
      if (paymentSuccessRef.current && sessionId && !hasShownToastRef.current) {
        hasShownToastRef.current = true;
        
        // Check if this session has already been processed
        const processedKey = `enrollment_processed_${sessionId}`;
        if (sessionStorage.getItem(processedKey)) {
          console.log('Enrollment already processed for session:', sessionId);
          // Clear URL parameters without processing again
          navigate('/parent-portal?tab=family', { replace: true });
          return;
        }

        console.log('Processing payment success in ParentPortal for session:', sessionId);
        
        try {
          console.log('Calling create-enrollment function for session:', sessionId);
          
          // Get access token for authenticated edge function call
          const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
          if (sessionError) {
            console.error('Error getting session for edge function call:', sessionError);
            throw new Error('Authentication issue while finalizing enrollment. Please sign in again.');
          }
          const accessToken = sessionData?.session?.access_token;
          
          // Call the secure edge function to create enrollments
          const { data: enrollmentResult, error: functionError } = await supabase.functions.invoke('create-enrollment', {
            body: { session_id: sessionId },
            headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
          });

          if (functionError) {
            console.error('Error calling create-enrollment function:', functionError);
            throw new Error(`Failed to create enrollment: ${functionError.message}`);
          }

          if (!enrollmentResult.success) {
            console.error('Enrollment function returned error:', enrollmentResult.error);
            throw new Error(enrollmentResult.error || 'Unknown enrollment error');
          }

          console.log('Successfully created enrollments:', enrollmentResult.enrollments?.length);
          
          // Mark this session as processed
          sessionStorage.setItem(processedKey, 'true');
          
          // Show success toast
          toast({
            title: "Payment & Enrollment Successful!",
            description: enrollmentResult.message || "Your payment has been processed and enrollment is complete.",
            variant: "default",
          });
          
        } catch (error: any) {
          console.error('Error processing enrollment after payment:', error);
          toast({
            title: "Payment Successful",
            description: `Your payment was processed but there was an issue with enrollment: ${error.message}. Please contact support.`,
            variant: "destructive"
          });
        }
        
        // Clear the URL parameter without reloading the page
        navigate('/parent-portal?tab=family', { replace: true });
      } 
      // Check for success from direct navigation (fallback)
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
    };

    processPaymentSuccess();
  }, [toast, navigate, searchParams]);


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
      <div className="min-h-screen bg-gradient-to-br from-primary via-accent to-primary/80">
        <Helmet>
          <title>Parent Portal | SparkMotion</title>
        </Helmet>
        
        {/* Header Bar */}
        <div className="bg-white/10 backdrop-blur-md border-b border-white/20 shadow-lg">
          <div className="container mx-auto px-4 py-6 flex justify-between items-center">
            <div className="flex items-center gap-4">
              {gymData?.name && (
                <div className="text-white font-bold text-2xl drop-shadow-lg">
                  {gymData.name}
                </div>
              )}
            </div>
            <Button 
              variant="ghost" 
              onClick={handleLogout} 
              className="flex items-center gap-2 text-white hover:bg-white/20 font-semibold shadow-md hover:shadow-lg transition-all"
            >
              <LogOut size={20} />
              <span>Logout</span>
            </Button>
          </div>
        </div>

        {/* Hero Section */}
        <div className="container mx-auto px-4 py-16 text-center">
          <h1 className="text-white text-5xl md:text-6xl font-bold mb-6 animate-fade-in-up drop-shadow-2xl">
            Welcome!
          </h1>
          <p className="text-white text-3xl md:text-4xl italic font-light animate-fade-in-up drop-shadow-lg" style={{ animationDelay: '0.1s' }}>
            How may we assist you?
          </p>
        </div>

        {/* Main Content */}
        <div className="container mx-auto px-4 pb-12">
          {paymentSuccessRef.current && (
            <Alert className="mb-8 bg-green-50 border-green-200 animate-scale-in">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertTitle className="text-green-800">Payment Successful</AlertTitle>
              <AlertDescription className="text-green-700">
                Thank you for your payment! Your enrollment has been processed successfully.
              </AlertDescription>
            </Alert>
          )}

          {/* Hero Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
            {/* Booking/Classes Card */}
            <button
              onClick={() => handleTabNavigation('classes')}
              className="group bg-white rounded-3xl shadow-2xl overflow-hidden transition-all duration-500 hover:shadow-[0_20px_60px_rgba(0,0,0,0.3)] hover:scale-105 animate-fade-in-up"
              style={{ animationDelay: '0.2s' }}
            >
              <div className="bg-white p-6">
                <h2 className="text-3xl font-bold text-primary">Enroll in Classes</h2>
              </div>
              <div className="bg-gradient-to-br from-blue-500 via-blue-600 to-blue-700 p-12 flex flex-col items-center justify-center min-h-[300px] relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-black/10 to-transparent" />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.1),transparent_50%)]" />
                <Users className="w-28 h-28 text-white mb-6 relative z-10 transition-transform duration-500 group-hover:scale-125 drop-shadow-2xl" />
                <p className="text-white font-semibold text-xl absolute bottom-8 left-8 right-8 text-center z-10 drop-shadow-lg">
                  Find and Enroll in Classes, Activities and Parties
                </p>
              </div>
            </button>

            {/* My Account Card */}
            <button
              onClick={() => handleTabNavigation('family')}
              className="group bg-white rounded-3xl shadow-2xl overflow-hidden transition-all duration-500 hover:shadow-[0_20px_60px_rgba(0,0,0,0.3)] hover:scale-105 animate-fade-in-up"
              style={{ animationDelay: '0.3s' }}
            >
              <div className="bg-white p-6">
                <h2 className="text-3xl font-bold text-primary">My Account</h2>
              </div>
              <div className="bg-gradient-to-br from-red-500 via-red-600 to-red-700 p-12 flex flex-col items-center justify-center min-h-[300px] relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-black/10 to-transparent" />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.1),transparent_50%)]" />
                <UserCircle className="w-28 h-28 text-white mb-6 relative z-10 transition-transform duration-500 group-hover:scale-125 drop-shadow-2xl" />
                <p className="text-white font-semibold text-xl absolute bottom-8 left-8 right-8 text-center z-10 drop-shadow-lg">
                  Pay and Manage your account
                </p>
              </div>
            </button>

            {/* Progress Card */}
            <button
              onClick={() => handleTabNavigation('progress')}
              className="group bg-white rounded-3xl shadow-2xl overflow-hidden transition-all duration-500 hover:shadow-[0_20px_60px_rgba(0,0,0,0.3)] hover:scale-105 animate-fade-in-up"
              style={{ animationDelay: '0.4s' }}
            >
              <div className="bg-white p-6">
                <h2 className="text-3xl font-bold text-primary">Progress</h2>
              </div>
              <div className="bg-gradient-to-br from-yellow-500 via-yellow-600 to-orange-500 p-12 flex flex-col items-center justify-center min-h-[300px] relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-black/10 to-transparent" />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.1),transparent_50%)]" />
                <TrendingUp className="w-28 h-28 text-white mb-6 relative z-10 transition-transform duration-500 group-hover:scale-125 drop-shadow-2xl" />
                <p className="text-white font-semibold text-xl absolute bottom-8 left-8 right-8 text-center z-10 drop-shadow-lg">
                  Track your child's progress and skills
                </p>
              </div>
            </button>
          </div>

          {/* Quick Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <button
              onClick={() => handleTabNavigation('students')}
              className="group bg-white/95 backdrop-blur-sm hover:bg-white text-primary rounded-2xl p-8 flex items-center justify-between transition-all duration-300 hover:shadow-2xl hover:scale-105 animate-fade-in-up shadow-xl"
              style={{ animationDelay: '0.5s' }}
            >
              <span className="text-xl font-bold">My Children</span>
              <div className="bg-primary/10 p-3 rounded-lg transition-transform duration-300 group-hover:scale-110">
                <Baby className="w-6 h-6 text-primary" />
              </div>
            </button>

            <button
              onClick={() => handleTabNavigation('enrollments')}
              className="group bg-white/95 backdrop-blur-sm hover:bg-white text-primary rounded-2xl p-8 flex items-center justify-between transition-all duration-300 hover:shadow-2xl hover:scale-105 animate-fade-in-up shadow-xl"
              style={{ animationDelay: '0.6s' }}
            >
              <span className="text-xl font-bold">Enrollments</span>
              <div className="bg-primary/10 p-3 rounded-lg transition-transform duration-300 group-hover:scale-110">
                <BookOpen className="w-6 h-6 text-primary" />
              </div>
            </button>

            <button
              onClick={() => handleTabNavigation('payments')}
              className="group bg-white/95 backdrop-blur-sm hover:bg-white text-primary rounded-2xl p-8 flex items-center justify-between transition-all duration-300 hover:shadow-2xl hover:scale-105 animate-fade-in-up shadow-xl"
              style={{ animationDelay: '0.7s' }}
            >
              <span className="text-xl font-bold">Payments</span>
              <div className="bg-primary/10 p-3 rounded-lg transition-transform duration-300 group-hover:scale-110">
                <CreditCard className="w-6 h-6 text-primary" />
              </div>
            </button>

            <button
              onClick={handleLogout}
              className="group bg-white/95 backdrop-blur-sm hover:bg-white text-destructive rounded-2xl p-8 flex items-center justify-between transition-all duration-300 hover:shadow-2xl hover:scale-105 animate-fade-in-up shadow-xl"
              style={{ animationDelay: '0.8s' }}
            >
              <span className="text-xl font-bold">Sign Out</span>
              <div className="bg-destructive/10 p-3 rounded-lg transition-transform duration-300 group-hover:scale-110">
                <LogOut className="w-6 h-6 text-destructive" />
              </div>
            </button>
          </div>

          {/* Tab Content - Hidden by default, shown when navigation occurs */}
          {activeTab !== 'family' && (
            <Card className="bg-white/95 backdrop-blur-sm rounded-3xl shadow-2xl animate-scale-in border-0">
              <Tabs value={activeTab} onValueChange={handleTabNavigation} className="w-full">
                <TabsList className={isMobile ? "flex flex-wrap h-auto m-6 bg-primary/10 p-2 rounded-2xl" : "grid grid-cols-6 m-6 bg-primary/10 p-2 rounded-2xl shadow-lg"}>
                  <TabsTrigger value="family" className="data-[state=active]:bg-white data-[state=active]:text-primary font-semibold">Family</TabsTrigger>
                  <TabsTrigger value="classes" className="data-[state=active]:bg-white data-[state=active]:text-primary font-semibold">Enroll in Classes</TabsTrigger>
                  <TabsTrigger value="students" className="data-[state=active]:bg-white data-[state=active]:text-primary font-semibold">Children</TabsTrigger>
                  <TabsTrigger value="enrollments" className="data-[state=active]:bg-white data-[state=active]:text-primary font-semibold">Enrollments</TabsTrigger>
                  <TabsTrigger value="payments" className="data-[state=active]:bg-white data-[state=active]:text-primary font-semibold">Payments</TabsTrigger>
                  <TabsTrigger value="progress" className="data-[state=active]:bg-white data-[state=active]:text-primary font-semibold">Progress</TabsTrigger>
                </TabsList>
                
                <TabsContent value="family" className="p-6 md:p-8">
                  <FamilyHub onNavigateToTab={handleTabNavigation} />
                </TabsContent>
                
                <TabsContent value="classes" className="p-6 md:p-8">
                  <ClassesTab />
                </TabsContent>

                <TabsContent value="students" className="p-6 md:p-8">
                  <StudentsTab />
                </TabsContent>

                <TabsContent value="enrollments" className="p-6 md:p-8">
                  <EnrollmentsTab />
                </TabsContent>
                
                <TabsContent value="payments" className="p-6 md:p-8">
                  <PaymentManager />
                </TabsContent>
                
                <TabsContent value="progress" className="p-6 md:p-8">
                  <SkillProgress />
                  <RatingForm />
                </TabsContent>
              </Tabs>
            </Card>
          )}
        </div>
      </div>
    </CartProvider>
  );
}
