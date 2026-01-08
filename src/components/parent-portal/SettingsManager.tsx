import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Settings, Bell, Shield } from 'lucide-react';
import type { Json } from '@/integrations/supabase/types';
import { PasswordChangeForm } from '@/components/shared/PasswordChangeForm';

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

export function SettingsManager() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [editNotificationsOpen, setEditNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationPreferences>(defaultPreferences);

  // Fetch user notification preferences
  const { data: userPreferences, isLoading: loadingPreferences, error: preferencesError } = useQuery({
    queryKey: ['user-notifications', user?.id],
    queryFn: async () => {
      if (!user?.id) throw new Error('No user ID available');
      
      const { data, error } = await supabase
        .from('users')
        .select('notification_preferences')
        .eq('id', user.id)
        .single();
        
      if (error) throw error;
      return (data.notification_preferences as unknown as NotificationPreferences) || defaultPreferences;
    },
    enabled: !!user?.id,
  });

  // Update notification preferences mutation
  const updateNotificationsMutation = useMutation({
    mutationFn: async () => {
      if (!user?.id) throw new Error('No user ID available');
      
      const { error } = await supabase
        .from('users')
        .update({
          notification_preferences: notifications as unknown as Json,
        })
        .eq('id', user.id);
        
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-notifications', user?.id] });
      setEditNotificationsOpen(false);
      toast({
        title: "Success",
        description: "Notification preferences updated successfully",
        variant: "default",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update notification preferences",
        variant: "destructive",
      });
    },
  });

  // Update state when notification preferences load
  useEffect(() => {
    if (userPreferences) {
      setNotifications({
        email_notifications: userPreferences.email_notifications ?? defaultPreferences.email_notifications,
        sms_notifications: userPreferences.sms_notifications ?? defaultPreferences.sms_notifications,
        marketing_emails: userPreferences.marketing_emails ?? defaultPreferences.marketing_emails,
        new_features: userPreferences.new_features ?? defaultPreferences.new_features,
        class_reminders: userPreferences.class_reminders ?? defaultPreferences.class_reminders,
        billing_alerts: userPreferences.billing_alerts ?? defaultPreferences.billing_alerts,
      });
    }
  }, [userPreferences]);

  const handleSaveNotifications = () => {
    updateNotificationsMutation.mutate();
  };

  const handlePasswordChange = async () => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(user?.email || '', {
        redirectTo: window.location.origin + '/parent-portal?tab=settings'
      });
      
      if (error) throw error;
      
      toast({
        title: "Password Reset Email Sent",
        description: "Check your email for password reset instructions",
        variant: "default",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to send password reset email",
        variant: "destructive",
      });
    }
  };

  if (loadingPreferences) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin" />
        <span className="ml-2">Loading settings...</span>
      </div>
    );
  }

  if (preferencesError) {
    return (
      <div className="text-center py-8">
        <p className="text-destructive">Error loading settings: {preferencesError.message}</p>
        <Button 
          variant="outline" 
          onClick={() => queryClient.invalidateQueries({ queryKey: ['user-notifications', user?.id] })}
          className="mt-4"
        >
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-6">
        <Settings className="h-5 w-5" />
        <h2 className="text-2xl font-bold">Settings</h2>
      </div>

      {/* Notification Preferences */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-4 w-4" />
            Notification Preferences
          </CardTitle>
          <CardDescription>
            Choose how you want to receive notifications
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="email-notifications">Email Notifications</Label>
              <p className="text-sm text-muted-foreground">
                Receive updates about classes, payments, and announcements via email
              </p>
            </div>
            <Switch
              id="email-notifications"
              checked={notifications.email_notifications}
              onCheckedChange={(checked) => 
                setNotifications({ ...notifications, email_notifications: checked })
              }
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="sms-notifications">SMS Notifications</Label>
              <p className="text-sm text-muted-foreground">
                Receive urgent notifications and reminders via text message
              </p>
            </div>
            <Switch
              id="sms-notifications"
              checked={notifications.sms_notifications}
              onCheckedChange={(checked) => 
                setNotifications({ ...notifications, sms_notifications: checked })
              }
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="marketing-emails">Marketing Emails</Label>
              <p className="text-sm text-muted-foreground">
                Receive promotional emails about special offers
              </p>
            </div>
            <Switch
              id="marketing-emails"
              checked={notifications.marketing_emails}
              onCheckedChange={(checked) => 
                setNotifications({ ...notifications, marketing_emails: checked })
              }
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="new-features">New Features</Label>
              <p className="text-sm text-muted-foreground">
                Get notified about new features and improvements
              </p>
            </div>
            <Switch
              id="new-features"
              checked={notifications.new_features}
              onCheckedChange={(checked) => 
                setNotifications({ ...notifications, new_features: checked })
              }
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="class-reminders">Class Reminders</Label>
              <p className="text-sm text-muted-foreground">
                Receive reminders about upcoming classes
              </p>
            </div>
            <Switch
              id="class-reminders"
              checked={notifications.class_reminders}
              onCheckedChange={(checked) => 
                setNotifications({ ...notifications, class_reminders: checked })
              }
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="billing-alerts">Billing Alerts</Label>
              <p className="text-sm text-muted-foreground">
                Get notified about billing and payment information
              </p>
            </div>
            <Switch
              id="billing-alerts"
              checked={notifications.billing_alerts}
              onCheckedChange={(checked) => 
                setNotifications({ ...notifications, billing_alerts: checked })
              }
            />
          </div>
          
          <Button
            onClick={handleSaveNotifications}
            disabled={updateNotificationsMutation.isPending}
          >
            {updateNotificationsMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              'Save Preferences'
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Security Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            Security
          </CardTitle>
          <CardDescription>
            Manage your account security settings
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="text-base font-medium">Change Password</Label>
            <p className="text-sm text-muted-foreground mb-4">
              Update your password to keep your account secure
            </p>
            <PasswordChangeForm showCurrentPassword={false} />
          </div>
        </CardContent>
      </Card>

      {/* Edit Notifications Dialog */}
      <Dialog open={editNotificationsOpen} onOpenChange={setEditNotificationsOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit Notification Preferences</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-4">
              <Label>Notification Preferences</Label>
              <div className="flex items-center justify-between">
                <Label htmlFor="edit-email-notifications">Email Notifications</Label>
                <Switch
                  id="edit-email-notifications"
                  checked={notifications.email_notifications}
                  onCheckedChange={(checked) => 
                    setNotifications({ ...notifications, email_notifications: checked })
                  }
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="edit-sms-notifications">SMS Notifications</Label>
                <Switch
                  id="edit-sms-notifications"
                  checked={notifications.sms_notifications}
                  onCheckedChange={(checked) => 
                    setNotifications({ ...notifications, sms_notifications: checked })
                  }
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="edit-marketing-emails">Marketing Emails</Label>
                <Switch
                  id="edit-marketing-emails"
                  checked={notifications.marketing_emails}
                  onCheckedChange={(checked) => 
                    setNotifications({ ...notifications, marketing_emails: checked })
                  }
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="edit-new-features">New Features</Label>
                <Switch
                  id="edit-new-features"
                  checked={notifications.new_features}
                  onCheckedChange={(checked) => 
                    setNotifications({ ...notifications, new_features: checked })
                  }
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="edit-class-reminders">Class Reminders</Label>
                <Switch
                  id="edit-class-reminders"
                  checked={notifications.class_reminders}
                  onCheckedChange={(checked) => 
                    setNotifications({ ...notifications, class_reminders: checked })
                  }
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="edit-billing-alerts">Billing Alerts</Label>
                <Switch
                  id="edit-billing-alerts"
                  checked={notifications.billing_alerts}
                  onCheckedChange={(checked) => 
                    setNotifications({ ...notifications, billing_alerts: checked })
                  }
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditNotificationsOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleSaveNotifications} 
              disabled={updateNotificationsMutation.isPending}
            >
              {updateNotificationsMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save Changes'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
