import React from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Link } from "react-router-dom"
import { Settings } from "lucide-react"

export const SettingsTabs = () => {
  return (
    <Tabs defaultValue="profile" className="w-full">
      <TabsList className="grid w-full grid-cols-6">
        <TabsTrigger value="profile">Profile</TabsTrigger>
        <TabsTrigger value="security">Security</TabsTrigger>
        <TabsTrigger value="notifications">Notifications</TabsTrigger>
        <TabsTrigger value="subscription">Subscription</TabsTrigger>
        <TabsTrigger value="appearance">Appearance</TabsTrigger>
        <TabsTrigger value="gym">Gym Settings</TabsTrigger>
      </TabsList>
      
      <TabsContent value="gym" className="space-y-6">
        <div className="space-y-2">
          <h3 className="text-lg font-medium">Gym Settings</h3>
          <p className="text-sm text-muted-foreground">
            Configure gym-specific settings including parent signup codes and other preferences.
          </p>
        </div>
        <Button asChild>
          <Link to="/settings/gym">
            <Settings className="h-4 w-4 mr-2" />
            Manage Gym Settings
          </Link>
        </Button>
      </TabsContent>
    </Tabs>
  );
};
