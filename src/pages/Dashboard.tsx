
import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatCard } from '@/components/dashboard/StatCard';
import { QuickActions } from '@/components/dashboard/QuickActions';
import { ClassCalendar } from '@/components/calendar/ClassCalendar';
import { Users, Calendar, CreditCard, TrendingUp, BarChart, Link as LinkIcon } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { StudentForm } from '@/components/students/StudentForm';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';

const Dashboard = () => {
  const [isAddingStudent, setIsAddingStudent] = useState(false);
  const { toast } = useToast();
  const { profile, gymData } = useAuth();
  const [copied, setCopied] = useState(false);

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

  return (
    <DashboardLayout>
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 mt-2">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Welcome back, {profile?.first_name || 'Admin'}</p>
        </div>
        <p className="text-sm text-muted-foreground mt-2 md:mt-0">
          Last updated: {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>
      
      {/* Admin Gym Code Card */}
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
      
      {/* Stats Overview */}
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
      
      {/* Quick Actions */}
      <div className="mb-6">
        <QuickActions onNewStudent={handleAddStudent} />
      </div>
      
      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Calendar */}
        <div className="lg:col-span-2">
          <ClassCalendar />
        </div>
        
        {/* Revenue Chart */}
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
      
      {/* New Student Dialog */}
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
