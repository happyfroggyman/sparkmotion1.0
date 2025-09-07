
// ZNE - 08/30/2025
import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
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
import { supabase } from '@/lib/supabaseClient';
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
  }, [gymData, loading, user, profile]);

  // Fetch gym data with priority on metadata gym_name
  useEffect(() => {
    const fetchGymName = async () => {
      if (!profile?.gym_id) {
        setGymName('No gym data available');
        return;
      }

      // First priority: Check user metadata for gym_name
      if (user?.user_metadata?.gym_name) {
        console.log('Using gym name from metadata:', user.user_metadata.gym_name);
        setGymName(user.user_metadata.gym_name);
        return;
      }

      // Second priority: Check gymData from context
      if (gymData?.name && gymData.name !== 'Unknown Gym') {
        console.log('Using gym name from gymData:', gymData.name);
        setGymName(gymData.name);
        return;
      }

      // Third priority: Retry fetching from database
      console.log('Attempting to fetch gym name from database...');
      let attempts = 0;
      const maxAttempts = 3;
      
      while (attempts < maxAttempts) {
        try {
          const { data, error } = await supabase
            .from('gyms')
            .select('name')
            .eq('id', profile.gym_id)
            .single();

          if (error) {
            console.error(`Error fetching gym data (attempt ${attempts + 1}):`, error);
            if (error.code === 'PGRST116' && attempts < maxAttempts - 1) {
              attempts++;
              await new Promise(resolve => setTimeout(resolve, 2000 * attempts));
              continue;
            }
          } else if (data?.name) {
            console.log('Gym data fetched successfully from retry:', data);
            setGymName(data.name);
            return;
          }
        } catch (error) {
          console.error(`Unexpected error fetching gym data (attempt ${attempts + 1}):`, error);
        }
        attempts++;
      }

      // Final fallback
      console.log('All gym name fetch attempts failed, using fallback');
      setGymName(gymData?.name || 'Unknown Gym');
    };

    fetchGymName();
  }, [profile?.gym_id, user?.user_metadata?.gym_name, gymData?.name]);
  
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 border-b bg-background">
        <div className="container flex h-16 items-center justify-between py-4">
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <UserRound className="h-6 w-6 text-primary" />
              <h1 className="text-xl font-bold">Staff Portal</h1>
            </div>
            <p className="text-sm text-gray-600 ml-8">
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
