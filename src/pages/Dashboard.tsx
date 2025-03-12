
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatCard } from '@/components/dashboard/StatCard';
import { QuickActions } from '@/components/dashboard/QuickActions';
import { ClassCalendar } from '@/components/calendar/ClassCalendar';
import { Users, Calendar, CreditCard, TrendingUp, BarChart } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const Dashboard = () => {
  return (
    <DashboardLayout>
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 mt-2">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Welcome back, Admin</p>
        </div>
        <p className="text-sm text-muted-foreground mt-2 md:mt-0">
          Last updated: {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>
      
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
        <QuickActions />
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
    </DashboardLayout>
  );
};

export default Dashboard;
