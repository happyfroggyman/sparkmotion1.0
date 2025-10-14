import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Loader2, RotateCcw, Plus, X, Download, Upload, Eye } from "lucide-react";
import { useReportBuilderSettings } from "@/hooks/useReportBuilderSettings";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { SettingsPreview } from "./SettingsPreview";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
  const { toast } = useToast();
  const [showPreview, setShowPreview] = useState(false);
  
  const [formData, setFormData] = useState({
    default_report_type: 'custom',
    default_date_range: 'last_30_days',
    default_result_limit: 1000,
    date_format: 'MM/DD/YYYY',
    time_format: '12h',
    currency_format: 'USD',
    number_decimals: 2,
    default_email_recipients: [] as string[],
    email_format: 'html',
    include_report_link: true,
    default_chart_type: 'bar',
    chart_color_scheme: ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#06b6d4'],
    data_source_preferences: {} as Record<string, any>,
  });

  const [newEmail, setNewEmail] = useState('');
  const [newColor, setNewColor] = useState('#3b82f6');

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
        default_email_recipients: settings.default_email_recipients || [],
        email_format: settings.email_format || 'html',
        include_report_link: settings.include_report_link ?? true,
        default_chart_type: settings.default_chart_type || 'bar',
        chart_color_scheme: settings.chart_color_scheme || ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#06b6d4'],
        data_source_preferences: settings.data_source_preferences || {},
      });
    }
  }, [settings]);

  const addEmail = () => {
    if (newEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
      setFormData({
        ...formData,
        default_email_recipients: [...formData.default_email_recipients, newEmail],
      });
      setNewEmail('');
    }
  };

  const removeEmail = (email: string) => {
    setFormData({
      ...formData,
      default_email_recipients: formData.default_email_recipients.filter(e => e !== email),
    });
  };

  const addColor = () => {
    if (newColor && /^#[0-9A-F]{6}$/i.test(newColor)) {
      setFormData({
        ...formData,
        chart_color_scheme: [...formData.chart_color_scheme, newColor],
      });
      setNewColor('#3b82f6');
    }
  };

  const removeColor = (index: number) => {
    setFormData({
      ...formData,
      chart_color_scheme: formData.chart_color_scheme.filter((_, i) => i !== index),
    });
  };

  const handleSave = async () => {
    // Validate settings before saving
    if (formData.default_result_limit < 1 || formData.default_result_limit > 100000) {
      toast({
        title: "Validation Error",
        description: "Result limit must be between 1 and 100,000",
        variant: "destructive",
      });
      return;
    }

    if (formData.number_decimals < 0 || formData.number_decimals > 10) {
      toast({
        title: "Validation Error",
        description: "Number decimals must be between 0 and 10",
        variant: "destructive",
      });
      return;
    }

    if (formData.chart_color_scheme.length === 0) {
      toast({
        title: "Validation Error",
        description: "At least one chart color is required",
        variant: "destructive",
      });
      return;
    }

    await updateSettings(formData);
  };

  const handleExport = () => {
    const dataStr = JSON.stringify(formData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `report-builder-settings-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
    
    toast({
      title: "Success",
      description: "Settings exported successfully",
    });
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const imported = JSON.parse(e.target?.result as string);
        
        // Validate imported data structure
        if (typeof imported !== 'object') {
          throw new Error('Invalid settings format');
        }

        setFormData({
          ...formData,
          ...imported,
        });

        toast({
          title: "Success",
          description: "Settings imported successfully",
        });
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to import settings. Invalid file format.",
          variant: "destructive",
        });
      }
    };
    reader.readAsText(file);
    
    // Reset the input
    event.target.value = '';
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

      {/* Email Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Email Settings</CardTitle>
          <CardDescription>
            Configure email delivery preferences for scheduled reports
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>Default Email Recipients</Label>
            <div className="space-y-2">
              <div className="flex gap-2">
                <Input
                  type="email"
                  placeholder="Enter email address"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addEmail()}
                />
                <Button type="button" onClick={addEmail} size="icon">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {formData.default_email_recipients.map((email) => (
                  <Badge key={email} variant="secondary" className="gap-1">
                    {email}
                    <X
                      className="h-3 w-3 cursor-pointer"
                      onClick={() => removeEmail(email)}
                    />
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email_format">Email Format</Label>
            <Select
              value={formData.email_format}
              onValueChange={(value) => setFormData({ ...formData, email_format: value })}
            >
              <SelectTrigger id="email_format">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="html">HTML (Rich Format)</SelectItem>
                <SelectItem value="plain">Plain Text</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="include_report_link">Include Report Link</Label>
              <p className="text-sm text-muted-foreground">
                Add a link to view the full report online
              </p>
            </div>
            <Switch
              id="include_report_link"
              checked={formData.include_report_link}
              onCheckedChange={(checked) => setFormData({ ...formData, include_report_link: checked })}
            />
          </div>
        </CardContent>
      </Card>

      {/* Visualization Defaults */}
      <Card>
        <CardHeader>
          <CardTitle>Visualization Defaults</CardTitle>
          <CardDescription>
            Set default chart types and color schemes
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="default_chart_type">Default Chart Type</Label>
            <Select
              value={formData.default_chart_type}
              onValueChange={(value) => setFormData({ ...formData, default_chart_type: value })}
            >
              <SelectTrigger id="default_chart_type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="bar">Bar Chart</SelectItem>
                <SelectItem value="line">Line Chart</SelectItem>
                <SelectItem value="pie">Pie Chart</SelectItem>
                <SelectItem value="area">Area Chart</SelectItem>
                <SelectItem value="scatter">Scatter Plot</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Chart Color Scheme</Label>
            <div className="space-y-2">
              <div className="flex gap-2">
                <Input
                  type="color"
                  value={newColor}
                  onChange={(e) => setNewColor(e.target.value)}
                  className="w-20 h-10"
                />
                <Input
                  type="text"
                  value={newColor}
                  onChange={(e) => setNewColor(e.target.value)}
                  placeholder="#3b82f6"
                  className="flex-1"
                />
                <Button type="button" onClick={addColor} size="icon">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {formData.chart_color_scheme.map((color, index) => (
                  <div
                    key={index}
                    className="relative group"
                  >
                    <div
                      className="w-10 h-10 rounded border-2 border-border cursor-pointer"
                      style={{ backgroundColor: color }}
                      title={color}
                    />
                    <X
                      className="absolute -top-1 -right-1 h-4 w-4 bg-destructive text-destructive-foreground rounded-full cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => removeColor(index)}
                    />
                  </div>
                ))}
              </div>
              <p className="text-sm text-muted-foreground">
                These colors will be used in charts. Click a color to remove it.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between">
        <div className="flex gap-2">
          <Dialog open={showPreview} onOpenChange={setShowPreview}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Eye className="h-4 w-4 mr-2" />
                Preview Settings
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Settings Preview</DialogTitle>
                <DialogDescription>
                  See how your settings will affect report formatting
                </DialogDescription>
              </DialogHeader>
              <SettingsPreview settings={formData} />
            </DialogContent>
          </Dialog>

          <Button variant="outline" onClick={handleExport}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>

          <Button variant="outline" asChild>
            <label htmlFor="import-settings" className="cursor-pointer">
              <Upload className="h-4 w-4 mr-2" />
              Import
              <input
                id="import-settings"
                type="file"
                accept=".json"
                className="hidden"
                onChange={handleImport}
              />
            </label>
          </Button>
        </div>

        <div className="flex gap-2">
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
    </div>
  );
};
