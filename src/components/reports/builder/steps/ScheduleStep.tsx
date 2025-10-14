import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CustomReportConfig, ScheduleFrequency } from "@/types/CustomReport";
import { Plus, X, Mail } from "lucide-react";
import { useState } from "react";

interface ScheduleStepProps {
  config: Partial<CustomReportConfig>;
  onUpdate: (updates: Partial<CustomReportConfig>) => void;
}

const frequencies: { value: ScheduleFrequency; label: string }[] = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "quarterly", label: "Quarterly" },
];

const daysOfWeek = [
  { value: 0, label: "Sunday" },
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
];

export function ScheduleStep({ config, onUpdate }: ScheduleStepProps) {
  const [newEmail, setNewEmail] = useState("");
  const schedule = config.schedule;

  const enableSchedule = (enabled: boolean) => {
    if (enabled) {
      onUpdate({
        schedule: {
          frequency: "weekly",
          time_of_day: "09:00",
          email_recipients: [],
          is_active: true,
        },
      });
    } else {
      onUpdate({ schedule: undefined });
    }
  };

  const updateSchedule = (updates: Partial<typeof schedule>) => {
    onUpdate({
      schedule: {
        ...schedule,
        ...updates,
      } as any,
    });
  };

  const addEmailRecipient = () => {
    if (newEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
      updateSchedule({
        email_recipients: [...(schedule?.email_recipients || []), newEmail],
      });
      setNewEmail("");
    }
  };

  const removeEmailRecipient = (email: string) => {
    updateSchedule({
      email_recipients: schedule?.email_recipients?.filter((e) => e !== email) || [],
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
        <div className="flex items-center gap-3">
          <Mail className="h-5 w-5 text-primary" />
          <div className="space-y-0.5">
            <Label>Schedule Automated Reports</Label>
            <p className="text-sm text-muted-foreground">
              Automatically run and email this report on a schedule
            </p>
          </div>
        </div>
        <Switch checked={!!schedule} onCheckedChange={enableSchedule} />
      </div>

      {schedule && (
        <div className="space-y-4 pt-4 border-t">
          <div className="space-y-2">
            <Label>Frequency</Label>
            <Select
              value={schedule.frequency}
              onValueChange={(value) =>
                updateSchedule({ frequency: value as ScheduleFrequency })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {frequencies.map((freq) => (
                  <SelectItem key={freq.value} value={freq.value}>
                    {freq.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {schedule.frequency === "weekly" && (
            <div className="space-y-2">
              <Label>Day of Week</Label>
              <Select
                value={schedule.day_of_week?.toString() || ""}
                onValueChange={(value) =>
                  updateSchedule({ day_of_week: parseInt(value) })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select day" />
                </SelectTrigger>
                <SelectContent>
                  {daysOfWeek.map((day) => (
                    <SelectItem key={day.value} value={day.value.toString()}>
                      {day.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {schedule.frequency === "monthly" && (
            <div className="space-y-2">
              <Label>Day of Month</Label>
              <Select
                value={schedule.day_of_month?.toString() || ""}
                onValueChange={(value) =>
                  updateSchedule({ day_of_month: parseInt(value) })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select day" />
                </SelectTrigger>
                <SelectContent>
                  {Array.from({ length: 28 }, (_, i) => i + 1).map((day) => (
                    <SelectItem key={day} value={day.toString()}>
                      {day}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label>Time of Day</Label>
            <Input
              type="time"
              value={schedule.time_of_day || "09:00"}
              onChange={(e) => updateSchedule({ time_of_day: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Email Recipients</Label>
              <Badge variant="secondary">{schedule.email_recipients?.length || 0} recipient(s)</Badge>
            </div>
            <p className="text-xs text-muted-foreground">Add email addresses to receive this report</p>
            <div className="flex gap-2">
              <Input
                type="email"
                placeholder="email@example.com"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && addEmailRecipient()}
              />
              <Button onClick={addEmailRecipient} size="sm">
                <Plus className="h-4 w-4 mr-1" />
                Add
              </Button>
            </div>
            {schedule.email_recipients && schedule.email_recipients.length > 0 && (
              <div className="space-y-2 mt-3">
                {schedule.email_recipients.map((email) => (
                  <div
                    key={email}
                    className="flex items-center justify-between p-3 bg-muted rounded-lg"
                  >
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">{email}</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeEmailRecipient(email)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
            <div className="space-y-0.5">
              <Label>Schedule Active</Label>
              <p className="text-sm text-muted-foreground">
                Enable or disable this schedule
              </p>
            </div>
            <Switch
              checked={schedule.is_active}
              onCheckedChange={(checked) => updateSchedule({ is_active: checked })}
            />
          </div>
        </div>
      )}
    </div>
  );
}
