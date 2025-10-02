
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, ClipboardCheck, List, PartyPopper, CreditCard, FileText, DollarSign } from "lucide-react";
import { ClassScheduler } from '@/components/classes/ClassScheduler';
import { AttendanceTracker } from '@/components/classes/AttendanceTracker';
import { ClassTypesTab } from '@/components/classes/ClassTypesTab';
import { EventsTab } from '@/components/classes/EventsTab';
import { PaymentProcessingTab } from '@/components/classes/PaymentProcessingTab';
import { PoliciesTab } from '@/components/classes/PoliciesTab';
import { MassBillingManager } from '@/components/billing/MassBillingManager';
import { useState, useEffect } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { useToast } from "@/hooks/use-toast";

const ClassScheduling = () => {
  // Get the current location and search params to determine if we need to set a specific active tab
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const tabFromQuery = searchParams.get('tab');
  const stripeSuccess = searchParams.get('stripe_success') === 'true';
  
  // Set default tab from location state or query param or default to "schedule"
  const defaultTab = tabFromQuery || 
                    (location.state?.activeTab) || 
                    "schedule";
  
  const [activeTab, setActiveTab] = useState(defaultTab);
  const { toast } = useToast();

  // Show success toast if returning from Stripe Connect with success flag
  useEffect(() => {
    if (stripeSuccess) {
      toast({
        title: "Stripe Connected Successfully",
        description: "Your Stripe account has been successfully connected. You can now process payments.",
        duration: 5000,
      });
    }
  }, [stripeSuccess, toast]);

  return (
    <DashboardLayout>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 mt-2">
        <div>
          <h1 className="text-3xl font-bold">Class Scheduling & Attendance</h1>
          <p className="text-muted-foreground">Manage class schedules and track attendance</p>
        </div>
      </div>

      <Tabs defaultValue="schedule" value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid grid-cols-7 w-full max-w-3xl mb-8">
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
          <TabsTrigger value="payment" className="flex items-center gap-2">
            <CreditCard className="h-4 w-4" />
            <span className="hidden sm:inline">Payment</span>
          </TabsTrigger>
          <TabsTrigger value="billing" className="flex items-center gap-2">
            <DollarSign className="h-4 w-4" />
            <span className="hidden sm:inline">Billing</span>
          </TabsTrigger>
          <TabsTrigger value="policies" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            <span className="hidden sm:inline">Policies</span>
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

        <TabsContent value="payment" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Payment Processing
              </CardTitle>
              <CardDescription>
                Connect Stripe and manage payment processing for classes and events
              </CardDescription>
            </CardHeader>
            <CardContent>
              <PaymentProcessingTab />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="billing" className="space-y-6">
          <MassBillingManager />
        </TabsContent>

        <TabsContent value="policies" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Policies & Agreements
              </CardTitle>
              <CardDescription>
                Upload and manage policy documents, waivers, and agreements for your gym
              </CardDescription>
            </CardHeader>
            <CardContent>
              <PoliciesTab />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </DashboardLayout>
  );
};

export default ClassScheduling;
