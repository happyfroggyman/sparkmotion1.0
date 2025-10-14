import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Loader2, RotateCcw } from "lucide-react";
import { useReportBuilderSettings } from "@/hooks/useReportBuilderSettings";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export const ReportBuilderSettings = () => {
  const { settings, loading, saving, updateSettings, resetToDefaults } = useReportBuilderSettings();
  
  const [formData, setFormData] = useState({
    default_report_type: 'custom',
    default_date_range: 'last_30_days',
    default_result_limit: 1000,
    date_format: 'MM/DD/YYYY',
    time_format: '12h',
    currency_format: 'USD',
    number_decimals: 2,
  });

  useEffect(() => {
    if (settings) {
      setFormData({
        default_report_type: settings.default_report_type,
        default_date_range: settings.default_date_range,
        default_result_limit: settings.default_result_limit,
        date_format: settings.date_format,
        time_format: settings.time_format,
        currency_format: settings.currency_format,
        number_decimals: settings.number_decimals,
      });
    }
  }, [settings]);

  const handleSave = async () => {
    await updateSettings(formData);
  };

  const handleReset = async () => {
    await resetToDefaults();
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Default Preferences */}
      <Card>
        <CardHeader>
          <CardTitle>Default Preferences</CardTitle>
          <CardDescription>
            Set default values for new reports
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="default_report_type">Default Report Type</Label>
            <Select
              value={formData.default_report_type}
              onValueChange={(value) => setFormData({ ...formData, default_report_type: value })}
            >
              <SelectTrigger id="default_report_type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="custom">Custom</SelectItem>
                <SelectItem value="enrollment">Enrollment</SelectItem>
                <SelectItem value="revenue">Revenue</SelectItem>
                <SelectItem value="attendance">Attendance</SelectItem>
                <SelectItem value="performance">Performance</SelectItem>
                <SelectItem value="financial">Financial</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="default_date_range">Default Date Range</Label>
            <Select
              value={formData.default_date_range}
              onValueChange={(value) => setFormData({ ...formData, default_date_range: value })}
            >
              <SelectTrigger id="default_date_range">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="yesterday">Yesterday</SelectItem>
                <SelectItem value="last_7_days">Last 7 Days</SelectItem>
                <SelectItem value="last_30_days">Last 30 Days</SelectItem>
                <SelectItem value="last_90_days">Last 90 Days</SelectItem>
                <SelectItem value="this_month">This Month</SelectItem>
                <SelectItem value="last_month">Last Month</SelectItem>
                <SelectItem value="this_year">This Year</SelectItem>
                <SelectItem value="last_year">Last Year</SelectItem>
                <SelectItem value="all_time">All Time</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="default_result_limit">Default Result Limit</Label>
            <Input
              id="default_result_limit"
              type="number"
              min="1"
              max="100000"
              value={formData.default_result_limit}
              onChange={(e) => setFormData({ ...formData, default_result_limit: parseInt(e.target.value) || 1000 })}
            />
            <p className="text-sm text-muted-foreground">
              Maximum number of rows to return (1-100,000)
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Display Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Display Settings</CardTitle>
          <CardDescription>
            Customize how data is formatted in reports
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="date_format">Date Format</Label>
            <Select
              value={formData.date_format}
              onValueChange={(value) => setFormData({ ...formData, date_format: value })}
            >
              <SelectTrigger id="date_format">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="MM/DD/YYYY">MM/DD/YYYY (12/31/2024)</SelectItem>
                <SelectItem value="DD/MM/YYYY">DD/MM/YYYY (31/12/2024)</SelectItem>
                <SelectItem value="YYYY-MM-DD">YYYY-MM-DD (2024-12-31)</SelectItem>
                <SelectItem value="MMM DD, YYYY">MMM DD, YYYY (Dec 31, 2024)</SelectItem>
                <SelectItem value="DD MMM YYYY">DD MMM YYYY (31 Dec 2024)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Time Format</Label>
            <RadioGroup
              value={formData.time_format}
              onValueChange={(value) => setFormData({ ...formData, time_format: value })}
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="12h" id="12h" />
                <Label htmlFor="12h" className="font-normal cursor-pointer">
                  12-hour (3:30 PM)
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="24h" id="24h" />
                <Label htmlFor="24h" className="font-normal cursor-pointer">
                  24-hour (15:30)
                </Label>
              </div>
            </RadioGroup>
          </div>

          <div className="space-y-2">
            <Label htmlFor="currency_format">Currency Format</Label>
            <Select
              value={formData.currency_format}
              onValueChange={(value) => setFormData({ ...formData, currency_format: value })}
            >
              <SelectTrigger id="currency_format">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="USD">USD ($)</SelectItem>
                <SelectItem value="EUR">EUR (€)</SelectItem>
                <SelectItem value="GBP">GBP (£)</SelectItem>
                <SelectItem value="CAD">CAD (C$)</SelectItem>
                <SelectItem value="AUD">AUD (A$)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="number_decimals">Number Decimals</Label>
            <Input
              id="number_decimals"
              type="number"
              min="0"
              max="10"
              value={formData.number_decimals}
              onChange={(e) => setFormData({ ...formData, number_decimals: parseInt(e.target.value) || 2 })}
            />
            <p className="text-sm text-muted-foreground">
              Number of decimal places to show (0-10)
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-3 justify-end">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline">
              <RotateCcw className="h-4 w-4 mr-2" />
              Reset to Defaults
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Reset to Defaults?</AlertDialogTitle>
              <AlertDialogDescription>
                This will reset all report builder settings to their default values. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleReset}>
                Reset Settings
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <Button onClick={handleSave} disabled={saving}>
          {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          Save Settings
        </Button>
      </div>
    </div>
  );
};
