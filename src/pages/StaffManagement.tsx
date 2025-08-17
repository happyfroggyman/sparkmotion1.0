
import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StaffScheduling } from "@/components/staff/StaffScheduling";
import { PayrollManagement } from "@/components/staff/PayrollManagement";
import { StaffList } from "@/components/staff/StaffList";
import { StaffTimeClockEntries } from "@/components/staff/StaffTimeClockEntries";
import StaffReviews from "@/components/staff/StaffReviews";
import { Calendar, DollarSign, Users, Clock, Star } from 'lucide-react';

const StaffManagement = () => {
  const [activeTab, setActiveTab] = useState("scheduling");

  return (
    <DashboardLayout>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 mt-2">
        <div>
          <h1 className="text-3xl font-bold">Staff Management</h1>
          <p className="text-muted-foreground">Schedule staff and manage payroll</p>
        </div>
      </div>

      <Tabs defaultValue="scheduling" value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid grid-cols-5 w-full max-w-2xl mb-8">
          <TabsTrigger value="scheduling" className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            <span className="hidden sm:inline">Scheduling</span>
          </TabsTrigger>
          <TabsTrigger value="payroll" className="flex items-center gap-2">
            <DollarSign className="h-4 w-4" />
            <span className="hidden sm:inline">Payroll</span>
          </TabsTrigger>
          <TabsTrigger value="staff" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            <span className="hidden sm:inline">Staff</span>
          </TabsTrigger>
          <TabsTrigger value="timeclock" className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            <span className="hidden sm:inline">Time Clock</span>
          </TabsTrigger>
          <TabsTrigger value="reviews" className="flex items-center gap-2">
            <Star className="h-4 w-4" />
            <span className="hidden sm:inline">Reviews</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="scheduling" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Staff Scheduling
              </CardTitle>
              <CardDescription>
                Optimize staff schedules based on availability, skills, and demand
              </CardDescription>
            </CardHeader>
            <CardContent>
              <StaffScheduling />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payroll" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5" />
                Payroll Management
              </CardTitle>
              <CardDescription>
                Process payroll, manage payments, and view pay history
              </CardDescription>
            </CardHeader>
            <CardContent>
              <PayrollManagement />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="staff" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Staff Directory
              </CardTitle>
              <CardDescription>
                View and manage your staff members
              </CardDescription>
            </CardHeader>
            <CardContent>
              <StaffList />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="timeclock" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Time Clock Entries
              </CardTitle>
              <CardDescription>
                View staff clock-in and clock-out records
              </CardDescription>
            </CardHeader>
            <CardContent>
              <StaffTimeClockEntries />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reviews" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Star className="h-5 w-5" />
                Staff Reviews
              </CardTitle>
              <CardDescription>
                View ratings and feedback from parents for your staff members
              </CardDescription>
            </CardHeader>
            <CardContent>
              <StaffReviews />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </DashboardLayout>
  );
};

export default StaffManagement;
