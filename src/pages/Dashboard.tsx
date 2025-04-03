
import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatCard } from '@/components/dashboard/StatCard';
import { QuickActions } from '@/components/dashboard/QuickActions';
import { ClassCalendar } from '@/components/calendar/ClassCalendar';
import { Users, Calendar, CreditCard, TrendingUp, BarChart, Link as LinkIcon, QrCode } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { StudentForm } from '@/components/students/StudentForm';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { QRCodeCanvas } from 'qrcode.react';
import { supabase } from '@/integrations/supabase/client';
import { Gym } from '@/types/supabase';

const Dashboard = () => {
  const [isAddingStudent, setIsAddingStudent] = useState(false);
  const { toast } = useToast();
  const { profile, gymData, refreshProfile } = useAuth();
  const [copied, setCopied] = useState(false);
  const [gym, setGym] = useState<Gym | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const handleAddStudent = () => {
    setIsAddingStudent(true);
  };

  const handleStudentAdded = () => {
    setIsAddingStudent(false);
    toast({
      title: 'Success',
      description: 'Student has been registered successfully',
    });
  };

  const copyGymCode = () => {
    if (gymData?.code) {
      navigator.clipboard.writeText(gymData.code);
      setCopied(true);
      toast({
        title: 'Copied to clipboard',
        description: 'You can now share this code with your staff members'
      });

      setTimeout(() => setCopied(false), 2000);
    }
  };

  useEffect(() => {
    // Ensure profile data is refreshed when component mounts
    if (profile?.role === 'admin') {
      console.log('Refreshing profile on mount');
      refreshProfile();
    }
  }, [profile?.role, refreshProfile]);

  useEffect(() => {
    const fetchGym = async () => {
      if (profile?.role === 'admin') {
        setIsLoading(true);
        try {
          if (gymData) {
            console.log('Using gym data from AuthContext:', gymData);
            setGym({
              id: gymData.id,
              name: gymData.name,
              code: gymData.code,
              parent_signup_code: gymData.parent_signup_code
            });
            setFetchError(null);
            setIsLoading(false);
            return;
          }

          if (!profile.gym_id) {
            console.log('No gym_id found in profile:', profile);
            setFetchError('No associated gym found. Please contact support.');
            setIsLoading(false);
            return;
          }

          console.log('Fetching gym data for admin user with gym_id:', profile.gym_id);
          const { data, error } = await supabase
            .from('gyms')
            .select('id, name, code, signup_code, parent_signup_code')
            .eq('id', profile.gym_id)
            .maybeSingle();
            
          if (error) {
            console.error('Error fetching gym data:', error.message);
            setFetchError('Failed to load gym data. Please try again later.');
          } else if (!data) {
            console.log('No gym found for this admin');
            setFetchError('No gym found for this admin. Please contact support.');
          } else {
            console.log('Gym data fetched successfully:', data);
            setGym(data);
            setFetchError(null);
          }
        } catch (error: any) {
          console.error('Error fetching gym:', error.message);
          setFetchError('Failed to load gym data. Please try again later.');
        } finally {
          setIsLoading(false);
        }
      }
    };
    
    // Only fetch gym data once profile has been loaded
    if (profile && profile.gym_id) {
      console.log('Profile has gym_id, fetching gym data:', profile.gym_id);
      fetchGym();
    } else if (profile) {
      console.log('Profile loaded but no gym_id found:', profile);
      setIsLoading(false);
    }
  }, [profile, gymData, toast]);
  
  const copySignupLink = (signupLink: string, gymName: string) => {
    navigator.clipboard.writeText(signupLink);
    toast({
      title: 'Copied to clipboard',
      description: `Signup link for ${gymName} copied to clipboard`,
    });
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 mt-2">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Welcome back, {profile?.first_name || 'Admin'}</p>
        </div>
        <p className="text-sm text-muted-foreground mt-2 md:mt-0">
          Last updated: {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard 
          title="Total Students" 
          value="248" 
          icon={<Users className="h-4 w-4" />} 
          trend={{ value: "12%", isPositive: true }}
        />
        <StatCard 
          title="Classes This Week" 
          value="56" 
          icon={<Calendar className="h-4 w-4" />} 
        />
        <StatCard 
          title="Monthly Revenue" 
          value="$28,459" 
          icon={<CreditCard className="h-4 w-4" />} 
          trend={{ value: "8%", isPositive: true }}
        />
        <StatCard 
          title="New Enrollments" 
          value="32" 
          icon={<TrendingUp className="h-4 w-4" />} 
          variant="colored"
        />
      </div>
      
      <div className="mb-6">
        <QuickActions onNewStudent={handleAddStudent} />
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2">
          <ClassCalendar />
        </div>
        
        <Card className="h-full">
          <CardHeader>
            <CardTitle className="flex items-center">
              <BarChart className="h-5 w-5 mr-2" />
              Revenue Trends
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-8">
              <div className="text-center py-12 px-4">
                <div className="bg-muted rounded-md w-full h-[180px] mb-3 flex items-center justify-center">
                  <p className="text-muted-foreground">Revenue Chart Placeholder</p>
                </div>
                <p className="text-sm text-muted-foreground">Monthly revenue breakdown for the past 6 months</p>
              </div>
              
              <div className="space-y-2">
                <h4 className="font-medium">Revenue Breakdown</h4>
                
                <div className="flex justify-between items-center text-sm">
                  <span>Class Tuition</span>
                  <span className="font-medium">$18,250</span>
                </div>
                <div className="h-2 bg-secondary rounded-full">
                  <div className="h-full bg-gym-purple rounded-full w-[65%]"></div>
                </div>
                
                <div className="flex justify-between items-center text-sm">
                  <span>Private Lessons</span>
                  <span className="font-medium">$6,320</span>
                </div>
                <div className="h-2 bg-secondary rounded-full">
                  <div className="h-full bg-gym-blue rounded-full w-[22%]"></div>
                </div>
                
                <div className="flex justify-between items-center text-sm">
                  <span>Merchandise</span>
                  <span className="font-medium">$3,889</span>
                </div>
                <div className="h-2 bg-secondary rounded-full">
                  <div className="h-full bg-gym-coral rounded-full w-[13%]"></div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Staff Invitation Code and Parent Signup Link sections moved to the bottom */}
      {profile?.role === 'admin' && gymData?.code && (
        <Card className="mb-6 bg-muted/50 border-dashed">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4">
              <div>
                <h3 className="text-lg font-medium flex items-center gap-2">
                  <LinkIcon className="h-4 w-4" />
                  Staff Invitation Code
                </h3>
                <p className="text-sm text-muted-foreground">
                  Share this code with your staff members so they can join your gym
                </p>
              </div>
              <div className="flex items-center gap-2">
                <code className="px-4 py-2 bg-background rounded-md font-mono text-lg">
                  {gymData.code}
                </code>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={copyGymCode}
                >
                  {copied ? 'Copied!' : 'Copy'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
      
      {profile?.role === 'admin' && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <QrCode className="h-5 w-5" />
              Parent Signup Link
            </CardTitle>
            <CardDescription>Share this link and QR code with parents to sign up for your gym</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-6">Loading gym data...</div>
            ) : fetchError ? (
              <div className="text-red-500 py-6">{fetchError}</div>
            ) : gym ? (
              <div className="border p-4 rounded-lg">
                <h3 className="text-lg font-medium mb-2">{gym.name}</h3>
                {gym.parent_signup_code ? (
                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <p className="mb-2 text-sm text-muted-foreground">
                        Share this link with parents to allow them to sign up:
                      </p>
                      <div className="flex gap-2 mb-4">
                        <code className="flex-1 px-3 py-2 bg-muted rounded text-sm break-all">
                          {`${window.location.origin}/parent-signup/${gym.parent_signup_code}`}
                        </code>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => copySignupLink(`${window.location.origin}/parent-signup/${gym.parent_signup_code}`, gym.name)}
                        >
                          Copy
                        </Button>
                      </div>
                    </div>
                    <div className="flex flex-col items-center justify-center">
                      <p className="mb-2 text-sm text-muted-foreground">Scan QR code to sign up:</p>
                      <div className="bg-white p-2 rounded-lg">
                        <QRCodeCanvas 
                          value={`${window.location.origin}/parent-signup/${gym.parent_signup_code}`} 
                          size={150} 
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div>
                    <p className="text-amber-500 mb-4">
                      No parent signup code is set for {gym.name}. Please update the gym settings to enable parent signup.
                    </p>
                    <p className="text-muted-foreground text-sm">
                      Contact support to set up your parent signup code if you don't have access to do this yourself.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-6">No gym data found</div>
            )}
          </CardContent>
        </Card>
      )}
      
      <Dialog open={isAddingStudent} onOpenChange={setIsAddingStudent}>
        <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Student</DialogTitle>
            <DialogDescription>
              Register a new student to the system
            </DialogDescription>
          </DialogHeader>
          <StudentForm onSuccess={handleStudentAdded} onCancel={() => setIsAddingStudent(false)} />
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default Dashboard;
