import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProfileSettings } from "./ProfileSettings";
import { NotificationSettings } from "./NotificationSettings";
import { AppearanceSettings } from "./AppearanceSettings";
import { SecuritySettings } from "./SecuritySettings";
import { CustomizationSettings } from "./CustomizationSettings";
import { SubscriptionSettings } from "./SubscriptionSettings";
import { AnnouncementManager } from "../admin/AnnouncementManager";
import { ImportDatabaseSettings } from "./ImportDatabaseSettings";
import { SubscriptionManager } from "../admin/SubscriptionManager";
import { BillingSettings } from "./BillingSettings";
import { User, Bell, Palette, Shield, Settings, MessageSquare, CreditCard, Database, CalendarDays } from "lucide-react";
import { useLocation } from "react-router-dom";
import { useEffect, useState } from "react";

export function SettingsTabs() {
  const location = useLocation();
  const [activeTab, setActiveTab] = useState("profile");

  useEffect(() => {
    const state = location.state as { activeTab?: string };
    if (state?.activeTab) {
      console.log('Setting active tab from navigation state:', state.activeTab);
      setActiveTab(state.activeTab);
    }
  }, [location.state]);

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
      <TabsList className="flex w-full border-b rounded-none h-auto p-0 bg-transparent space-x-4 px-6 pt-4">
        <TabsTrigger 
          value="profile" 
          className="flex items-center gap-2 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none pb-4 px-2"
        >
          <User className="h-4 w-4" />
          <span>Profile</span>
        </TabsTrigger>
        
        <TabsTrigger 
          value="subscription" 
          className="flex items-center gap-2 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none pb-4 px-2"
        >
          <CreditCard className="h-4 w-4" />
          <span>Subscription</span>
        </TabsTrigger>
        
        <TabsTrigger 
          value="billing" 
          className="flex items-center gap-2 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none pb-4 px-2"
        >
          <CalendarDays className="h-4 w-4" />
          <span>Billing</span>
        </TabsTrigger>
        
        <TabsTrigger 
          value="notifications" 
          className="flex items-center gap-2 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none pb-4 px-2"
        >
          <Bell className="h-4 w-4" />
          <span>Notifications</span>
        </TabsTrigger>
        
        <TabsTrigger 
          value="appearance" 
          className="flex items-center gap-2 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none pb-4 px-2"
        >
          <Palette className="h-4 w-4" />
          <span>Appearance</span>
        </TabsTrigger>
        
        <TabsTrigger 
          value="security" 
          className="flex items-center gap-2 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none pb-4 px-2"
        >
          <Shield className="h-4 w-4" />
          <span>Security</span>
        </TabsTrigger>

        <TabsTrigger 
          value="customization" 
          className="flex items-center gap-2 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none pb-4 px-2"
        >
          <Settings className="h-4 w-4" />
          <span>Customization</span>
        </TabsTrigger>

        <TabsTrigger 
          value="import-database" 
          className="flex items-center gap-2 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none pb-4 px-2"
        >
          <Database className="h-4 w-4" />
          <span>Import Database</span>
        </TabsTrigger>

        <TabsTrigger 
          value="announcements" 
          className="flex items-center gap-2 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none pb-4 px-2"
        >
          <MessageSquare className="h-4 w-4" />
          <span>Announcements</span>
        </TabsTrigger>
      </TabsList>
      
      <TabsContent value="profile" className="p-6">
        <ProfileSettings />
      </TabsContent>
      
      <TabsContent value="subscription" className="p-6">
        <SubscriptionManager />
      </TabsContent>
      
      <TabsContent value="billing" className="p-6">
        <BillingSettings />
      </TabsContent>
      
      <TabsContent value="notifications" className="p-6">
        <NotificationSettings />
      </TabsContent>
      
      <TabsContent value="appearance" className="p-6">
        <AppearanceSettings />
      </TabsContent>
      
      <TabsContent value="security" className="p-6">
        <SecuritySettings />
      </TabsContent>

      <TabsContent value="customization" className="p-6">
        <CustomizationSettings />
      </TabsContent>

      <TabsContent value="import-database" className="p-6">
        <ImportDatabaseSettings />
      </TabsContent>

      <TabsContent value="announcements" className="p-6">
        <AnnouncementManager />
      </TabsContent>
    </Tabs>
  );
}
