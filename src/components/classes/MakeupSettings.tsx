import { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Settings, Calendar, Hash, Info } from 'lucide-react';

interface MakeupSettingsProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface GymSettings {
  makeup_system_enabled: boolean;
  makeup_expiration_days: number;
  max_makeups_per_month: number;
}

export function MakeupSettings({ open, onOpenChange }: MakeupSettingsProps) {
  const { profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const gymId = profile?.gym_id;

  const [settings, setSettings] = useState<GymSettings>({
    makeup_system_enabled: false,
    makeup_expiration_days: 30,
    max_makeups_per_month: 2,
  });

  // Fetch current gym settings
  const { data: gymSettings } = useQuery({
    queryKey: ['gym-makeup-settings', gymId],
    queryFn: async () => {
      if (!gymId) return null;
      const { data, error } = await supabase
        .from('gyms')
        .select('makeup_system_enabled, makeup_expiration_days, max_makeups_per_month')
        .eq('id', gymId)
        .single();
      if (error) throw error;
      return data as GymSettings;
    },
    enabled: !!gymId
  });

  useEffect(() => {
    if (gymSettings) {
      setSettings({
        makeup_system_enabled: gymSettings.makeup_system_enabled ?? false,
        makeup_expiration_days: gymSettings.makeup_expiration_days ?? 30,
        max_makeups_per_month: gymSettings.max_makeups_per_month ?? 2,
      });
    }
  }, [gymSettings]);

  const updateSettingsMutation = useMutation({
    mutationFn: async (newSettings: GymSettings) => {
      if (!gymId) throw new Error('No gym ID');
      const { error } = await supabase
        .from('gyms')
        .update(newSettings)
        .eq('id', gymId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['gym-makeup-settings'] });
      toast({
        title: 'Settings updated',
        description: 'Makeup class settings have been saved.',
      });
      onOpenChange(false);
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to update settings.',
        variant: 'destructive',
      });
    },
  });

  const handleSave = () => {
    updateSettingsMutation.mutate(settings);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Makeup Class Settings
          </DialogTitle>
          <DialogDescription>
            Configure how makeup classes work for your gym.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Enable/Disable Toggle */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Enable Makeup System</Label>
              <p className="text-sm text-muted-foreground">
                Allow students to make up missed classes
              </p>
            </div>
            <Switch
              checked={settings.makeup_system_enabled}
              onCheckedChange={(checked) =>
                setSettings({ ...settings, makeup_system_enabled: checked })
              }
            />
          </div>

          {settings.makeup_system_enabled && (
            <>
              {/* Expiration Days */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Makeup Expiration (Days)
                </Label>
                <Input
                  type="number"
                  min={1}
                  max={365}
                  value={settings.makeup_expiration_days}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      makeup_expiration_days: parseInt(e.target.value) || 30,
                    })
                  }
                />
                <p className="text-xs text-muted-foreground">
                  How long students have to use their makeup credits
                </p>
              </div>

              {/* Max Makeups Per Month */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Hash className="h-4 w-4" />
                  Max Makeups Per Month
                </Label>
                <Input
                  type="number"
                  min={1}
                  max={10}
                  value={settings.max_makeups_per_month}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      max_makeups_per_month: parseInt(e.target.value) || 2,
                    })
                  }
                />
                <p className="text-xs text-muted-foreground">
                  Maximum makeup classes a student can accumulate per month
                </p>
              </div>

              {/* Info Box */}
              <div className="rounded-lg bg-muted p-4 space-y-2">
                <div className="flex items-start gap-2">
                  <Info className="h-4 w-4 mt-0.5 text-muted-foreground" />
                  <div className="text-sm">
                    <p className="font-medium">How it works:</p>
                    <ul className="mt-1 space-y-1 text-muted-foreground list-disc list-inside">
                      <li>When a student is marked absent or excused, a makeup credit is created</li>
                      <li>Admins can schedule makeup classes for any available date</li>
                      <li>Credits expire after the configured period</li>
                      <li>Students can only have up to the max makeups per month</li>
                    </ul>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={updateSettingsMutation.isPending}>
            {updateSettingsMutation.isPending ? 'Saving...' : 'Save Settings'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
