
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, ClipboardCheck, List, PartyPopper } from "lucide-react";
import { ClassScheduler } from '@/components/classes/ClassScheduler';
import { AttendanceTracker } from '@/components/classes/AttendanceTracker';
import { ClassTypesTab } from '@/components/classes/ClassTypesTab';
import { EventsTab } from '@/components/classes/EventsTab';
import { useState } from 'react';
import { useLocation } from 'react-router-dom';

const ClassScheduling = () => {
  // Get the current location to determine if we need to set a specific active tab
  const location = useLocation();
  const defaultTab = location.state?.activeTab || "schedule";
  const [activeTab, setActiveTab] = useState(defaultTab);

  return (
    <DashboardLayout>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 mt-2">
        <div>
          <h1 className="text-3xl font-bold">Class Scheduling & Attendance</h1>
          <p className="text-muted-foreground">Manage class schedules and track attendance</p>
        </div>
      </div>

      <Tabs defaultValue="schedule" value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid grid-cols-4 w-full max-w-md mb-8">
          <TabsTrigger value="schedule" className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            <span className="hidden sm:inline">Schedule</span>
          </TabsTrigger>
          <TabsTrigger value="events" className="flex items-center gap-2">
            <PartyPopper className="h-4 w-4" />
            <span className="hidden sm:inline">Events</span>
          </TabsTrigger>
          <TabsTrigger value="attendance" className="flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4" />
            <span className="hidden sm:inline">Attendance</span>
          </TabsTrigger>
          <TabsTrigger value="types" className="flex items-center gap-2">
            <List className="h-4 w-4" />
            <span className="hidden sm:inline">Class Types</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="schedule" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Class Scheduling
              </CardTitle>
              <CardDescription>
                Schedule and manage your gym classes
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ClassScheduler />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="events" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <PartyPopper className="h-5 w-5" />
                Event Scheduling
              </CardTitle>
              <CardDescription>
                Schedule and manage gym events like open gyms and birthday parties
              </CardDescription>
            </CardHeader>
            <CardContent>
              <EventsTab />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="attendance" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ClipboardCheck className="h-5 w-5" />
                Attendance Tracking
              </CardTitle>
              <CardDescription>
                Track and manage attendance for classes and sessions
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AttendanceTracker />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="types" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <List className="h-5 w-5" />
                Class Types
              </CardTitle>
              <CardDescription>
                Manage your class type categories
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ClassTypesTab />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </DashboardLayout>
  );
};

export default ClassScheduling;
