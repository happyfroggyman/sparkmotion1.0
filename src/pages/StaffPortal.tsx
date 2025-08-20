
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AIChatbox } from '@/components/chat/AIChatbox';
import { FloatingChatButton } from '@/components/chat/FloatingChatButton';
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
  Search,
  MessageCircle
} from 'lucide-react';

export default function StaffPortal() {
  const { user, profile, gymData, loading } = useAuth();
  const [showAIChat, setShowAIChat] = useState(false);
  const navigate = useNavigate();
  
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
    }
    if (profile) {
      console.log("User profile gym_id:", profile.gym_id);
    }
  }, [gymData, loading, user, profile]);
  
  const getGymDisplayText = () => {
    if (loading) return 'Loading gym...';
    if (gymData?.name) return gymData.name;
    return 'No gym data available';
  };
  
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
              {getGymDisplayText()}
            </p>
          </div>
          
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setShowAIChat(!showAIChat)}
            >
              <MessageCircle className="h-4 w-4 mr-2" />
              Chat
            </Button>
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
              href="#time-clock"
            />
            <QuickAccessCard 
              title="Attendance"
              icon={<CheckSquare className="h-6 w-6" />}
              description="Track student attendance"
              href="#attendance"
            />
            <QuickAccessCard 
              title="Skill Tracking"
              icon={<Award className="h-6 w-6" />}
              description="Evaluate student skills"
              href="#skill-tracking"
            />
            <QuickAccessCard 
              title="Student Search"
              icon={<Search className="h-6 w-6" />}
              description="Find students and classes"
              href="#search"
            />
          </div>
          
          <Tabs defaultValue="attendance" className="w-full">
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
      
      {showAIChat && <AIChatbox onClose={() => setShowAIChat(false)} />}
      
      {/* Add floating chat button */}
      <FloatingChatButton />
    </div>
  );
}

function QuickAccessCard({ title, icon, description, href }: { 
  title: string; 
  icon: React.ReactNode; 
  description: string;
  href: string;
}) {
  return (
    <a href={href}>
      <Card className="hover:bg-accent transition-colors cursor-pointer h-full">
        <CardContent className="p-4 flex flex-col justify-between h-full">
          <div className="flex items-center gap-3 mb-2">
            <div className="text-primary">{icon}</div>
            <CardTitle className="text-lg">{title}</CardTitle>
          </div>
          <p className="text-sm text-muted-foreground">{description}</p>
        </CardContent>
      </Card>
    </a>
  );
}
