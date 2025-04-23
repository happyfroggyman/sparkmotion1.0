
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, ClipboardCheck } from "lucide-react";
import { ClassScheduler } from '@/components/classes/ClassScheduler';
import { AttendanceTracker } from '@/components/classes/AttendanceTracker';
import { useState } from 'react';

const ClassScheduling = () => {
  const [activeTab, setActiveTab] = useState("schedule");
  const [refreshKey, setRefreshKey] = useState(0);

  const handleClassAdded = () => {
    // Refresh the component with the attendance tab
    setActiveTab("attendance");
    setRefreshKey(prev => prev + 1);
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 mt-2">
        <div>
          <h1 className="text-3xl font-bold">Class Scheduling & Attendance</h1>
          <p className="text-muted-foreground">Manage class schedules and track attendance</p>
        </div>
      </div>

      <Tabs defaultValue="schedule" value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid grid-cols-2 w-full max-w-md mb-8">
          <TabsTrigger value="schedule" className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            <span className="hidden sm:inline">Schedule</span>
          </TabsTrigger>
          <TabsTrigger value="attendance" className="flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4" />
            <span className="hidden sm:inline">Attendance</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="schedule" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                AI-Powered Class Scheduling
              </CardTitle>
              <CardDescription>
                Drag and drop classes with AI-recommended optimizations
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ClassScheduler onClassAdded={handleClassAdded} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="attendance" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ClipboardCheck className="h-5 w-5" />
                Real-Time Attendance Tracking
              </CardTitle>
              <CardDescription>
                Track and manage attendance for classes and sessions
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AttendanceTracker key={refreshKey} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </DashboardLayout>
  );
};

export default ClassScheduling;
