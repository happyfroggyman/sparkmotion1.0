import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";
import type { Json } from "@/integrations/supabase/types";

interface NotificationPreferences {
  email_notifications: boolean;
  sms_notifications: boolean;
  marketing_emails: boolean;
  new_features: boolean;
  class_reminders: boolean;
  billing_alerts: boolean;
}

const defaultPreferences: NotificationPreferences = {
  email_notifications: true,
  sms_notifications: false,
  marketing_emails: false,
  new_features: true,
  class_reminders: true,
  billing_alerts: true,
};

export function NotificationSettings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [settings, setSettings] = useState<NotificationPreferences>(defaultPreferences);

  // Fetch notification preferences from database
  const { data: preferences, isLoading, isError } = useQuery({
    queryKey: ['admin-notification-preferences', user?.id],
    queryFn: async () => {
      if (!user?.id) throw new Error("User not authenticated");
      
      const { data, error } = await supabase
        .from('users')
        .select('notification_preferences')
        .eq('id', user.id)
        .single();
      
      if (error) throw error;
      return data.notification_preferences as unknown as NotificationPreferences | null;
    },
    enabled: !!user?.id,
  });

  // Update local state when preferences are fetched
  useEffect(() => {
    if (preferences) {
      setSettings({
        email_notifications: preferences.email_notifications ?? defaultPreferences.email_notifications,
        sms_notifications: preferences.sms_notifications ?? defaultPreferences.sms_notifications,
        marketing_emails: preferences.marketing_emails ?? defaultPreferences.marketing_emails,
        new_features: preferences.new_features ?? defaultPreferences.new_features,
        class_reminders: preferences.class_reminders ?? defaultPreferences.class_reminders,
        billing_alerts: preferences.billing_alerts ?? defaultPreferences.billing_alerts,
      });
    }
  }, [preferences]);

  // Mutation to save preferences
  const updateMutation = useMutation({
    mutationFn: async (newPreferences: NotificationPreferences) => {
      if (!user?.id) throw new Error("User not authenticated");
      
      const { error } = await supabase
        .from('users')
        .update({ notification_preferences: newPreferences as unknown as Json })
        .eq('id', user.id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-notification-preferences', user?.id] });
      toast({
        title: "Notification settings updated",
        description: "Your notification preferences have been saved.",
      });
    },
    onError: (error) => {
      console.error("Error saving notification preferences:", error);
      toast({
        title: "Error saving preferences",
        description: "Failed to save your notification preferences. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleChange = (key: keyof NotificationPreferences, value: boolean) => {
    setSettings((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate(settings);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        <span className="ml-2 text-muted-foreground">Loading preferences...</span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="text-center py-8">
        <p className="text-destructive">Failed to load notification preferences.</p>
        <Button 
          variant="outline" 
          className="mt-4"
          onClick={() => queryClient.invalidateQueries({ queryKey: ['admin-notification-preferences', user?.id] })}
        >
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium">Notification Preferences</h3>
        <p className="text-sm text-muted-foreground">
          Manage how you receive notifications and alerts.
        </p>
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label className="text-base">Email Notifications</Label>
              <p className="text-sm text-muted-foreground">
                Receive notifications via email
              </p>
            </div>
            <Switch
              checked={settings.email_notifications}
              onCheckedChange={(checked) => handleChange("email_notifications", checked)}
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label className="text-base">SMS Notifications</Label>
              <p className="text-sm text-muted-foreground">
                Receive notifications via text message
              </p>
            </div>
            <Switch
              checked={settings.sms_notifications}
              onCheckedChange={(checked) => handleChange("sms_notifications", checked)}
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label className="text-base">Marketing Emails</Label>
              <p className="text-sm text-muted-foreground">
                Receive promotional emails about special offers
              </p>
            </div>
            <Switch
              checked={settings.marketing_emails}
              onCheckedChange={(checked) => handleChange("marketing_emails", checked)}
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label className="text-base">New Features</Label>
              <p className="text-sm text-muted-foreground">
                Get notified about new features and improvements
              </p>
            </div>
            <Switch
              checked={settings.new_features}
              onCheckedChange={(checked) => handleChange("new_features", checked)}
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label className="text-base">Class Reminders</Label>
              <p className="text-sm text-muted-foreground">
                Receive reminders about upcoming classes
              </p>
            </div>
            <Switch
              checked={settings.class_reminders}
              onCheckedChange={(checked) => handleChange("class_reminders", checked)}
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label className="text-base">Billing Alerts</Label>
              <p className="text-sm text-muted-foreground">
                Get notified about billing and payment information
              </p>
            </div>
            <Switch
              checked={settings.billing_alerts}
              onCheckedChange={(checked) => handleChange("billing_alerts", checked)}
            />
          </div>
        </div>
        
        <div className="flex justify-end">
          <Button type="submit" disabled={updateMutation.isPending}>
            {updateMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Preferences"
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
