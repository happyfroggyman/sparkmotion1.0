
// ZNE - 08/30/2025
import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { getSupabase } from '@/lib/supabaseClient';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FloatingChatButton } from '@/components/chat/FloatingChatButton';
import { MessageMenu } from '@/components/messaging/MessageMenu';
import { StaffAttendance } from '@/components/staff-portal/StaffAttendance';
import { StaffSkillTracking } from '@/components/staff-portal/StaffSkillTracking';
import { StaffTimeClock } from '@/components/staff-portal/StaffTimeClock';
import { StaffAccount } from '@/components/staff-portal/StaffAccount';
import { StaffSearch } from '@/components/staff-portal/StaffSearch';
import { UserMenu } from '@/components/auth/UserMenu';
import { 
  UserRound, 
  ClockIcon, 
  CheckSquare, 
  Award,
  BookOpen,
  Search
} from 'lucide-react';

export default function StaffPortal() {
  const { user, profile, gymData, loading } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [gymName, setGymName] = useState<string>('Loading gym...');
  
  const supabase = getSupabase();
  
  // Get the active tab from URL parameters, default to "attendance"
  const activeTab = searchParams.get('tab') || 'attendance';
  
  // Check authentication and role on mount
  useEffect(() => {
    if (!loading) {
      if (!user || user.user_metadata?.role !== 'staff') {
        console.log('User not authenticated or not a staff member, redirecting to /staff/auth');
        navigate('/staff/auth', { replace: true });
      } else {
        console.log('Staff role verified, rendering Staff Portal');
      }
    }
  }, [user, loading, navigate]);

  // Wait for loading to complete and ensure user is authenticated before rendering
  if (loading || !user || user.user_metadata?.role !== 'staff') {
    return null; // Prevent flash of content while loading or redirecting
  }
  
  // Enhanced gym name fetching with metadata priority
  useEffect(() => {
    const fetchGymName = async () => {
      if (!profile?.gym_id) {
        console.warn('StaffPortal: No gym_id found in profile, using default');
        setGymName('Gym Name Unavailable');
        return;
      }

      // Priority 1: Use gym_name from user metadata
      const metadataGymName = user?.user_metadata?.gym_name;
      if (metadataGymName && metadataGymName !== 'Unknown Gym') {
        console.log('StaffPortal: Using gym_name from metadata:', metadataGymName);
        setGymName(metadataGymName);
        return;
      }

      // Priority 2: Use existing gymData if available and not "Unknown Gym"
      if (gymData?.name && gymData.name !== 'Unknown Gym') {
        console.log('StaffPortal: Using gym_name from gymData:', gymData.name);
        setGymName(gymData.name);
        return;
      }

      // Priority 3: Call edge function to bypass RLS restrictions
      console.log('StaffPortal: Calling edge function to fetch gym data for gym_id:', profile.gym_id);
      try {
        const { data, error } = await supabase.functions.invoke('get-gym-info', {
          body: { gym_id: profile.gym_id }
        });

        if (error) {
          console.error('StaffPortal: Edge function error:', error);
          setGymName('Service Error');
          return;
        }

        if (data?.gym_name) {
          console.log('StaffPortal: Gym data fetched via edge function:', data.gym_name);
          setGymName(data.gym_name);
          return;
        }

        // Fallback: Direct database fetch with enhanced logging
        console.log('StaffPortal: Fallback to direct database fetch for gym_id:', profile.gym_id);
        const { data: gymData, error: dbError } = await supabase
          .from('gyms')
          .select('name, id')
          .eq('id', profile.gym_id)
          .single();

        if (dbError) {
          console.error('StaffPortal: Database error:', dbError.message, dbError.details, dbError.code);
          if (dbError.code === 'PGRST116') {
            console.warn('StaffPortal: RLS blocking access to gym_id:', profile.gym_id, '- using fallback name');
            setGymName('SparkMotion Gym'); // Generic fallback name
          } else {
            setGymName('Database Error');
          }
        } else if (gymData?.name) {
          console.log('StaffPortal: Gym data fetched successfully:', gymData);
          setGymName(gymData.name);
        } else {
          console.warn('StaffPortal: No gym name returned, using fallback');
          setGymName('SparkMotion Gym');
        }
      } catch (error) {
        console.error('StaffPortal: Exception during gym fetch:', error);
        setGymName('SparkMotion Gym'); // Generic fallback
      }
    };

    if (!loading && profile?.gym_id) {
      fetchGymName();
    }
  }, [profile?.gym_id, user?.user_metadata?.gym_name, gymData?.name, loading, supabase]);

  // Debug logging
  useEffect(() => {
    console.log("StaffPortal gymData:", gymData);
    console.log("StaffPortal loading state:", loading);
    if (user && user.user_metadata) {
      console.log("User metadata gym_id:", user.user_metadata.gym_id);
      console.log("User metadata gym_name:", user.user_metadata.gym_name);
    }
    if (profile) {
      console.log("User profile gym_id:", profile.gym_id);
    }
    console.log("Final gym name displayed:", gymName);
  }, [gymData, loading, user, profile, gymName]);
  
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 border-b bg-background">
        <div className="container flex h-16 items-center justify-between py-4">
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <UserRound className="h-6 w-6 text-primary" />
              <h1 className="text-xl font-bold">Staff Portal</h1>
            </div>
            <p className="text-sm text-muted-foreground ml-8">
              {gymName}
            </p>
          </div>
          
          <div className="flex items-center gap-2">
            <MessageMenu />
            <UserMenu />
          </div>
        </div>
      </header>
      
      <main className="flex-1 container py-6">
        <div className="grid gap-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <QuickAccessCard 
              title="Time Clock"
              icon={<ClockIcon className="h-6 w-6" />}
              description="Clock in/out and view time records"
              onClick={() => setSearchParams({ tab: 'time-clock' })}
            />
            <QuickAccessCard 
              title="Attendance"
              icon={<CheckSquare className="h-6 w-6" />}
              description="Track student attendance"
              onClick={() => setSearchParams({ tab: 'attendance' })}
            />
            <QuickAccessCard 
              title="Skill Tracking"
              icon={<Award className="h-6 w-6" />}
              description="Evaluate student skills"
              onClick={() => setSearchParams({ tab: 'skills' })}
            />
            <QuickAccessCard 
              title="Student Search"
              icon={<Search className="h-6 w-6" />}
              description="Find students and classes"
              onClick={() => {
                const searchSection = document.getElementById('search');
                searchSection?.scrollIntoView({ behavior: 'smooth' });
              }}
            />
          </div>
          
          <Tabs value={activeTab} onValueChange={(value) => setSearchParams({ tab: value })} className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="attendance">Attendance</TabsTrigger>
              <TabsTrigger value="skills">Skill Tracking</TabsTrigger>
              <TabsTrigger value="time-clock">Time Clock</TabsTrigger>
              <TabsTrigger value="account">My Account</TabsTrigger>
            </TabsList>
            
            <TabsContent value="attendance" id="attendance">
              <StaffAttendance />
            </TabsContent>
            
            <TabsContent value="skills" id="skill-tracking">
              <StaffSkillTracking />
            </TabsContent>
            
            <TabsContent value="time-clock" id="time-clock">
              <StaffTimeClock />
            </TabsContent>
            
            <TabsContent value="account">
              <StaffAccount />
            </TabsContent>
          </Tabs>
          
          <div id="search" className="pt-6">
            <StaffSearch />
          </div>
        </div>
      </main>
      
      {/* Add floating chat button */}
      <FloatingChatButton />
    </div>
  );
}

function QuickAccessCard({ title, icon, description, onClick }: { 
  title: string; 
  icon: React.ReactNode; 
  description: string;
  onClick: () => void;
}) {
  return (
    <div onClick={onClick}>
      <Card className="hover:bg-accent transition-colors cursor-pointer h-full">
        <CardContent className="p-4 flex flex-col justify-between h-full">
          <div className="flex items-center gap-3 mb-2">
            <div className="text-primary">{icon}</div>
            <CardTitle className="text-lg">{title}</CardTitle>
          </div>
          <p className="text-sm text-muted-foreground">{description}</p>
        </CardContent>
      </Card>
    </div>
  );
}
