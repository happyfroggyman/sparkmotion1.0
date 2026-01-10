import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { CalendarDays, Info, Loader2 } from "lucide-react";

export function BillingSettings() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [billingAnchorEnabled, setBillingAnchorEnabled] = useState(false);
  const [billingAnchorDay, setBillingAnchorDay] = useState<number | null>(null);

  useEffect(() => {
    fetchBillingSettings();
  }, [profile?.gym_id]);

  const fetchBillingSettings = async () => {
    if (!profile?.gym_id) return;
    
    try {
      const { data, error } = await supabase
        .from('gyms')
        .select('billing_anchor_enabled, billing_anchor_day')
        .eq('id', profile.gym_id)
        .single();

      if (error) throw error;

      setBillingAnchorEnabled(data?.billing_anchor_enabled || false);
      setBillingAnchorDay(data?.billing_anchor_day || null);
    } catch (error) {
      console.error('Error fetching billing settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!profile?.gym_id) return;

    // Validate that day is selected if enabled
    if (billingAnchorEnabled && !billingAnchorDay) {
      toast({
        title: "Billing day required",
        description: "Please select a billing day when synchronized billing is enabled.",
        variant: "destructive"
      });
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from('gyms')
        .update({
          billing_anchor_enabled: billingAnchorEnabled,
          billing_anchor_day: billingAnchorEnabled ? billingAnchorDay : null
        })
        .eq('id', profile.gym_id);

      if (error) throw error;

      toast({
        title: "Settings saved",
        description: "Billing settings have been updated successfully."
      });
    } catch (error) {
      console.error('Error saving billing settings:', error);
      toast({
        title: "Error",
        description: "Failed to save billing settings.",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const getDaySuffix = (day: number) => {
    if (day >= 11 && day <= 13) return 'th';
    switch (day % 10) {
      case 1: return 'st';
      case 2: return 'nd';
      case 3: return 'rd';
      default: return 'th';
    }
  };

  const calculateProrationExample = () => {
    if (!billingAnchorDay) return null;
    
    const today = new Date();
    const currentDay = today.getDate();
    const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
    
    // Example signup on the 18th
    const exampleSignupDay = 18;
    
    // Calculate days until anchor
    let daysUntilAnchor;
    if (exampleSignupDay < billingAnchorDay) {
      daysUntilAnchor = billingAnchorDay - exampleSignupDay;
    } else {
      daysUntilAnchor = (daysInMonth - exampleSignupDay) + billingAnchorDay;
    }
    
    const prorationPercent = Math.round((daysUntilAnchor / daysInMonth) * 100);
    
    return { daysUntilAnchor, prorationPercent, exampleSignupDay };
  };

  const prorationExample = billingAnchorDay ? calculateProrationExample() : null;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5" />
            Synchronized Billing
          </CardTitle>
          <CardDescription>
            Charge all class subscriptions on the same day each month. New signups will be automatically prorated.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Enable Toggle */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="billing-anchor">Enable Synchronized Billing</Label>
              <p className="text-sm text-muted-foreground">
                When enabled, all class subscriptions will be charged on the same day each month.
              </p>
            </div>
            <Switch
              id="billing-anchor"
              checked={billingAnchorEnabled}
              onCheckedChange={setBillingAnchorEnabled}
            />
          </div>

          {/* Day Selection */}
          {billingAnchorEnabled && (
            <div className="space-y-2">
              <Label htmlFor="billing-day">Billing Day</Label>
              <Select
                value={billingAnchorDay?.toString() || ""}
                onValueChange={(value) => setBillingAnchorDay(parseInt(value))}
              >
                <SelectTrigger id="billing-day" className="w-[200px]">
                  <SelectValue placeholder="Select day" />
                </SelectTrigger>
                <SelectContent>
                  {Array.from({ length: 28 }, (_, i) => i + 1).map((day) => (
                    <SelectItem key={day} value={day.toString()}>
                      {day}{getDaySuffix(day)} of each month
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Days 1-28 only to ensure consistency across all months.
              </p>
            </div>
          )}

          {/* Info Alert */}
          {billingAnchorEnabled && billingAnchorDay && (
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription className="space-y-2">
                <p className="font-medium">How synchronized billing works:</p>
                <ul className="list-disc list-inside space-y-1 text-sm">
                  <li>New signups are prorated from their start date until the billing day</li>
                  <li>On the {billingAnchorDay}{getDaySuffix(billingAnchorDay)}, they're charged the full monthly amount</li>
                  {prorationExample && (
                    <li>
                      <span className="font-medium">Example:</span> If someone signs up on the {prorationExample.exampleSignupDay}th, 
                      they pay ~{prorationExample.prorationPercent}% for the first partial month ({prorationExample.daysUntilAnchor} days)
                    </li>
                  )}
                </ul>
              </AlertDescription>
            </Alert>
          )}

          {/* Save Button */}
          <div className="pt-4">
            <Button onClick={handleSave} disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save Changes'
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
