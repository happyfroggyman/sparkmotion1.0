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

interface NotificationPreferences {
  email: boolean;
  sms: boolean;
}

export function SettingsManager() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [editNotificationsOpen, setEditNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationPreferences>({ email: false, sms: false });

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
      return (data.notification_preferences as any) || { email: false, sms: false };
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
          notification_preferences: notifications as any,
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
      setNotifications(userPreferences);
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
              checked={notifications.email}
              onCheckedChange={(checked) => 
                setNotifications({ ...notifications, email: checked })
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
              checked={notifications.sms}
              onCheckedChange={(checked) => 
                setNotifications({ ...notifications, sms: checked })
              }
            />
          </div>
          <Button
            onClick={() => setEditNotificationsOpen(true)}
            disabled={updateNotificationsMutation.isPending}
          >
            {updateNotificationsMutation.isPending ? 'Saving...' : 'Save Preferences'}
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
            <Label>Password</Label>
            <p className="text-sm text-muted-foreground mb-2">
              Last updated: Not available
            </p>
            <Button variant="outline" onClick={handlePasswordChange}>
              Change Password
            </Button>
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
                  checked={notifications.email}
                  onCheckedChange={(checked) => 
                    setNotifications({ ...notifications, email: checked })
                  }
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="edit-sms-notifications">SMS Notifications</Label>
                <Switch
                  id="edit-sms-notifications"
                  checked={notifications.sms}
                  onCheckedChange={(checked) => 
                    setNotifications({ ...notifications, sms: checked })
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