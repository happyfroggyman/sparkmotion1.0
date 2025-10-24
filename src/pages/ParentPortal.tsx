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
import { useNavigate, useLocation, useSearchParams, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { getSupabase } from "@/lib/supabaseClient";
import { useToast } from "@/hooks/use-toast";
import { CartProvider } from "@/contexts/CartContext";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { CheckCircle } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { motion } from "framer-motion";
import { useGymBranding } from "@/hooks/useGymBranding";
import { Loader2 } from "lucide-react";
import sparkmotionLogo from "@/assets/sparkmotion-logo.png";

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
  const { gymSlug } = useParams<{ gymSlug: string }>();
  const isPortalSubdomain = window.location.hostname.startsWith('portal.');
  
  const supabaseClient = getSupabase();
  
  // Use useRef to track if we've shown the toast already
  const hasShownToastRef = useRef(false);

  // Fetch gym details and branding in a single optimized query with caching
  const { gymDetails, branding, isLoading: brandingLoading } = useGymBranding(gymSlug);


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
          const basePath = isPortalSubdomain ? `/${gymSlug}` : `/${gymSlug}/parent-portal`;
          navigate(`${basePath}?tab=family`, { replace: true });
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
        const basePath = isPortalSubdomain ? `/${gymSlug}` : `/${gymSlug}/parent-portal`;
        navigate(`${basePath}?tab=family`, { replace: true });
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

  const handleAuthAction = async () => {
    if (!user) {
      // User is not logged in, redirect to auth page
      const path = isPortalSubdomain ? `/${gymSlug}/auth` : `/${gymSlug}/parent/auth`;
      navigate(path);
      return;
    }
    
    // User is logged in, perform logout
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

  // Animation variants for framer-motion
  const staggerContainer = {
    hidden: { opacity: 1 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.05,
      },
    },
  };

  const fadeIn = {
    hidden: {
      opacity: 0,
    },
    visible: {
      opacity: 1,
      transition: {
        duration: 0.5,
        ease: "easeOut",
      },
    },
  };

  // Show loading screen while branding is being fetched (only on first load, not with cache)
  if (brandingLoading) {
    return (
      <div 
        className="min-h-screen flex items-center justify-center bg-primary"
        style={{
          ...(branding?.primary_color && {
            backgroundColor: branding.primary_color,
          }),
        }}
      >
        <Loader2 className="animate-spin text-white" size={48} />
      </div>
    );
  }

  return (
    <CartProvider>
      <div 
        className="pb-24 md:pb-12 md:min-h-screen overscroll-y-none relative"
        style={{
          backgroundColor: branding?.primary_color || 'hsl(var(--slate-900))',
          ...(branding?.background_image_url && {
            backgroundImage: `url(${branding.background_image_url})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundAttachment: 'fixed',
          }),
        }}
      >
        {branding?.background_transparency && branding?.background_image_url && (
          <div className="absolute inset-0 bg-black/30" />
        )}
        
        <div className="relative z-10">
          <Helmet>
            <title>Parent Portal | SparkMotion</title>
          </Helmet>
          
          {/* Header Bar */}
          <div className="bg-white/10 backdrop-blur-sm border-b border-white/20">
            <div className="container mx-auto px-4 py-2 flex justify-between items-center">
              <div className="flex flex-col gap-0.5">
                {gymDetails?.name && (
                  <div className="text-white font-semibold text-base">
                    {gymDetails.name}
                  </div>
                )}
                {(gymDetails?.street || gymDetails?.city) && (
                  <div className="text-white/90 text-xs">
                    {[
                      gymDetails.street,
                      [gymDetails.city, gymDetails.state].filter(Boolean).join(', '),
                      gymDetails.postal_code
                    ].filter(Boolean).join(' ')}
                  </div>
                )}
                {gymDetails?.phone_number && (
                  <div className="text-white/90 text-xs">
                    {gymDetails.phone_number}
                  </div>
                )}
              </div>
              <Button 
                variant="ghost" 
                onClick={handleAuthAction} 
                className="flex items-center gap-1.5 text-white hover:bg-white/20 h-8 px-3 text-sm"
              >
                <LogOut size={16} />
                <span>{user ? "Logout" : "Login"}</span>
              </Button>
            </div>
          </div>

          {/* Hero Section */}
          <div className="container mx-auto px-4 py-3 md:py-4 text-center">
            {branding?.splash_image_url ? (
              <div className="relative mb-3">
                <img 
                  src={branding.splash_image_url} 
                  alt="Welcome" 
                  className="w-full max-w-xl mx-auto rounded-lg shadow-2xl"
                />
                {branding.splash_title && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <h1 className="text-white text-2xl md:text-3xl font-bold drop-shadow-lg">
                      {branding.splash_title}
                    </h1>
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="flex justify-center mb-2">
                  <img 
                    src={branding?.logo_url || sparkmotionLogo} 
                    alt="Gym Logo" 
                    className="h-20 w-20 rounded-full object-cover border-2 border-white/30 shadow-lg"
                  />
                </div>
                <h1 className="text-white text-2xl md:text-3xl font-bold mb-1 animate-fade-in-up">
                  Welcome!
                </h1>
                <p className="text-white/90 text-lg md:text-xl italic font-light animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
                  How may we assist you?
                </p>
              </>
            )}
          </div>

        {/* Main Content */}
        <div className="container mx-auto px-4 pb-4">
          {paymentSuccessRef.current && (
            <Alert className="mb-3 bg-green-50 border-green-200 animate-scale-in">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertTitle className="text-green-800">Payment Successful</AlertTitle>
              <AlertDescription className="text-green-700">
                Thank you for your payment! Your enrollment has been processed successfully.
              </AlertDescription>
            </Alert>
          )}

          {/* Hero Cards Grid */}
          <motion.div 
            className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-3 max-w-5xl mx-auto"
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
          >
            {/* Booking/Classes Card */}
            <motion.button
              variants={fadeIn}
              whileHover={{ scale: 1.03, transition: { type: "spring", stiffness: 300, damping: 15 } }}
              onClick={() => {
                const path = isPortalSubdomain ? `/${gymSlug}/classes` : `/${gymSlug}/parent-portal/classes`;
                navigate(path);
              }}
              className="group rounded-xl shadow-xl overflow-hidden transition-all duration-300 hover:shadow-2xl"
              style={{
                backgroundColor: branding?.secondary_color || undefined,
              }}
            >
              <div 
                className="p-4 bg-card border-t-4 border-card-foreground/10"
                style={{
                  backgroundColor: branding?.secondary_color ? 'transparent' : undefined,
                }}
              >
                <h2 
                  className="text-base md:text-lg font-bold mb-1 text-center"
                  style={{
                    color: branding?.secondary_color ? '#FFFFFF' : 'hsl(var(--card-foreground))',
                  }}
                >
                  Enroll in Classes
                </h2>
              </div>
              <div 
                className="p-4 md:p-6 flex flex-col items-center justify-center min-h-[80px] md:min-h-[120px]"
                style={{
                  backgroundColor: branding?.mobile_color || undefined,
                }}
              >
                <Users 
                  className="w-10 md:w-14 h-10 md:h-14 mb-2 md:mb-3 transition-transform duration-300 group-hover:scale-110"
                  style={{
                    color: branding?.mobile_color ? '#FFFFFF' : 'hsl(var(--secondary-foreground))',
                  }}
                />
                <p 
                  className="font-medium text-xs md:text-sm text-center"
                  style={{
                    color: branding?.mobile_color ? '#FFFFFF' : 'hsl(var(--secondary-foreground))',
                  }}
                >
                  Find and Enroll in Classes, Events and Parties
                </p>
              </div>
            </motion.button>

            {/* My Account Card */}
            <motion.button
              variants={fadeIn}
              whileHover={{ scale: 1.03, transition: { type: "spring", stiffness: 300, damping: 15 } }}
              onClick={() => {
                const path = isPortalSubdomain ? `/${gymSlug}/account` : `/${gymSlug}/parent-portal/account`;
                navigate(path);
              }}
              className="group rounded-xl shadow-xl overflow-hidden transition-all duration-300 hover:shadow-2xl"
              style={{
                backgroundColor: branding?.secondary_color || undefined,
              }}
            >
              <div 
                className="p-4 bg-card border-t-4 border-card-foreground/10"
                style={{
                  backgroundColor: branding?.secondary_color ? 'transparent' : undefined,
                }}
              >
                <h2 
                  className="text-base md:text-lg font-bold mb-1 text-center"
                  style={{
                    color: branding?.secondary_color ? '#FFFFFF' : 'hsl(var(--card-foreground))',
                  }}
                >
                  My Account
                </h2>
              </div>
              <div 
                className="p-4 md:p-6 flex flex-col items-center justify-center min-h-[80px] md:min-h-[120px]"
                style={{
                  backgroundColor: branding?.mobile_color || undefined,
                }}
              >
                <UserCircle 
                  className="w-10 md:w-14 h-10 md:h-14 mb-2 md:mb-3 transition-transform duration-300 group-hover:scale-110"
                  style={{
                    color: branding?.mobile_color ? '#FFFFFF' : 'hsl(var(--secondary-foreground))',
                  }}
                />
                <p 
                  className="font-medium text-xs md:text-sm text-center"
                  style={{
                    color: branding?.mobile_color ? '#FFFFFF' : 'hsl(var(--secondary-foreground))',
                  }}
                >
                  Pay and Manage your account
                </p>
              </div>
            </motion.button>

            <motion.button
              variants={fadeIn}
              whileHover={{ scale: 1.03, transition: { type: "spring", stiffness: 300, damping: 15 } }}
              onClick={() => {
                const path = isPortalSubdomain ? `/${gymSlug}/account?tab=progress` : `/${gymSlug}/parent-portal/account?tab=progress`;
                navigate(path);
              }}
              className="group rounded-xl shadow-xl overflow-hidden transition-all duration-300 hover:shadow-2xl col-span-2 md:col-span-1 max-w-md mx-auto w-full"
              style={{
                backgroundColor: branding?.secondary_color || undefined,
              }}
            >
              <div 
                className="p-4 bg-card border-t-4 border-card-foreground/10"
                style={{
                  backgroundColor: branding?.secondary_color ? 'transparent' : undefined,
                }}
              >
                <h2 
                  className="text-base md:text-lg font-bold mb-1 text-center"
                  style={{
                    color: branding?.secondary_color ? '#FFFFFF' : 'hsl(var(--card-foreground))',
                  }}
                >
                  Progress
                </h2>
              </div>
              <div 
                className="p-4 md:p-6 flex flex-col items-center justify-center min-h-[80px] md:min-h-[120px]"
                style={{
                  backgroundColor: branding?.mobile_color || undefined,
                }}
              >
                <TrendingUp 
                  className="w-10 md:w-14 h-10 md:h-14 mb-2 md:mb-3 transition-transform duration-300 group-hover:scale-110"
                  style={{
                    color: branding?.mobile_color ? '#FFFFFF' : 'hsl(var(--secondary-foreground))',
                  }}
                />
                <p 
                  className="font-medium text-xs md:text-sm text-center"
                  style={{
                    color: branding?.mobile_color ? '#FFFFFF' : 'hsl(var(--secondary-foreground))',
                  }}
                >
                  Track your child's progress and skills
                </p>
              </div>
            </motion.button>
          </motion.div>

          {/* Quick Action Buttons */}
          <motion.div 
            className="grid grid-cols-2 lg:grid-cols-4 gap-2 mb-3 max-w-4xl mx-auto"
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
          >
            <motion.button
              variants={fadeIn}
              onClick={() => {
                const path = isPortalSubdomain ? `/${gymSlug}/account?tab=students` : `/${gymSlug}/parent-portal/account?tab=students`;
                navigate(path);
              }}
              className="group rounded-lg p-2.5 md:p-3 flex items-center justify-between transition-all duration-300"
              style={{
                backgroundColor: branding?.secondary_color || 'rgba(255, 255, 255, 0.1)',
                color: branding?.secondary_color ? '#FFFFFF' : '#FFFFFF',
                border: branding?.secondary_color ? 'none' : '1px solid rgba(255, 255, 255, 0.2)',
              }}
            >
              <span className="text-xs md:text-sm font-medium">My Children</span>
              <div 
                className="p-1.5 md:p-2 rounded-md transition-transform duration-300 group-hover:scale-110"
                style={{
                  backgroundColor: branding?.mobile_color || 'rgba(255, 255, 255, 0.2)',
                }}
              >
                <Baby 
                  className="w-4 md:w-5 h-4 md:h-5"
                  style={{
                    color: branding?.mobile_color ? '#000000' : '#FFFFFF',
                  }}
                />
              </div>
            </motion.button>

            <motion.button
              variants={fadeIn}
              onClick={() => {
                const path = isPortalSubdomain ? `/${gymSlug}/account?tab=enrollments` : `/${gymSlug}/parent-portal/account?tab=enrollments`;
                navigate(path);
              }}
              className="group rounded-lg p-2.5 md:p-3 flex items-center justify-between transition-all duration-300"
              style={{
                backgroundColor: branding?.secondary_color || 'rgba(255, 255, 255, 0.1)',
                color: branding?.secondary_color ? '#FFFFFF' : '#FFFFFF',
                border: branding?.secondary_color ? 'none' : '1px solid rgba(255, 255, 255, 0.2)',
              }}
            >
              <span className="text-xs md:text-sm font-medium">Enrollments</span>
              <div 
                className="p-1.5 md:p-2 rounded-md transition-transform duration-300 group-hover:scale-110"
                style={{
                  backgroundColor: branding?.mobile_color || 'rgba(255, 255, 255, 0.2)',
                }}
              >
                <BookOpen 
                  className="w-4 md:w-5 h-4 md:h-5"
                  style={{
                    color: branding?.mobile_color ? '#000000' : '#FFFFFF',
                  }}
                />
              </div>
            </motion.button>

            <motion.button
              variants={fadeIn}
              onClick={() => {
                const path = isPortalSubdomain ? `/${gymSlug}/account?tab=payments` : `/${gymSlug}/parent-portal/account?tab=payments`;
                navigate(path);
              }}
              className="group rounded-lg p-2.5 md:p-3 flex items-center justify-between transition-all duration-300"
              style={{
                backgroundColor: branding?.secondary_color || 'rgba(255, 255, 255, 0.1)',
                color: branding?.secondary_color ? '#FFFFFF' : '#FFFFFF',
                border: branding?.secondary_color ? 'none' : '1px solid rgba(255, 255, 255, 0.2)',
              }}
            >
              <span className="text-xs md:text-sm font-medium">Payments</span>
              <div 
                className="p-1.5 md:p-2 rounded-md transition-transform duration-300 group-hover:scale-110"
                style={{
                  backgroundColor: branding?.mobile_color || 'rgba(255, 255, 255, 0.2)',
                }}
              >
                <CreditCard 
                  className="w-4 md:w-5 h-4 md:h-5"
                  style={{
                    color: branding?.mobile_color ? '#000000' : '#FFFFFF',
                  }}
                />
              </div>
            </motion.button>

            <motion.button
              variants={fadeIn}
              onClick={handleAuthAction}
              className="group rounded-lg p-2.5 md:p-3 flex items-center justify-between transition-all duration-300"
              style={{
                backgroundColor: branding?.secondary_color || 'rgba(255, 255, 255, 0.1)',
                color: branding?.secondary_color ? '#FFFFFF' : '#FFFFFF',
                border: branding?.secondary_color ? 'none' : '1px solid rgba(255, 255, 255, 0.2)',
              }}
            >
              <span className="text-xs md:text-sm font-medium">{user ? "Sign Out" : "Sign In"}</span>
              <div 
                className="p-1.5 md:p-2 rounded-md transition-transform duration-300 group-hover:scale-110"
                style={{
                  backgroundColor: branding?.mobile_color || 'rgba(255, 255, 255, 0.2)',
                }}
              >
                <LogOut 
                  className="w-4 md:w-5 h-4 md:h-5"
                  style={{
                    color: branding?.mobile_color ? '#000000' : '#FFFFFF',
                  }}
                />
              </div>
            </motion.button>
          </motion.div>

        </div>
        </div>
      </div>
    </CartProvider>
  );
}
