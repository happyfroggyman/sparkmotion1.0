import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface ReportBuilderSettings {
  id?: string;
  gym_id: string;
  default_report_type: string;
  default_date_range: string;
  default_result_limit: number;
  date_format: string;
  time_format: string;
  currency_format: string;
  number_decimals: number;
  default_email_recipients: string[];
  email_format: string;
  include_report_link: boolean;
  default_chart_type: string;
  chart_color_scheme: string[];
  data_source_preferences: Record<string, any>;
}

const defaultSettings: Omit<ReportBuilderSettings, 'id' | 'gym_id'> = {
  default_report_type: 'custom',
  default_date_range: 'last_30_days',
  default_result_limit: 1000,
  date_format: 'MM/DD/YYYY',
  time_format: '12h',
  currency_format: 'USD',
  number_decimals: 2,
  default_email_recipients: [],
  email_format: 'html',
  include_report_link: true,
  default_chart_type: 'bar',
  chart_color_scheme: ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#06b6d4'],
  data_source_preferences: {},
};

export const useReportBuilderSettings = () => {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [settings, setSettings] = useState<ReportBuilderSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const gym_id = profile?.gym_id;

  useEffect(() => {
    if (gym_id) {
      fetchSettings();
    }
  }, [gym_id]);

  const fetchSettings = async () => {
    if (!gym_id) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('report_builder_settings')
        .select('*')
        .eq('gym_id', gym_id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          // No settings found, create default
          await createDefaultSettings();
        } else {
          throw error;
        }
      } else {
        setSettings({
          ...data,
          chart_color_scheme: Array.isArray(data.chart_color_scheme) ? data.chart_color_scheme as string[] : [],
          data_source_preferences: typeof data.data_source_preferences === 'object' ? data.data_source_preferences as Record<string, any> : {},
        } as ReportBuilderSettings);
      }
    } catch (error) {
      console.error('Error fetching report builder settings:', error);
      toast({
        title: "Error",
        description: "Failed to load report settings",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const createDefaultSettings = async () => {
    if (!gym_id) return;

    try {
      const newSettings = {
        gym_id,
        ...defaultSettings,
      };

      const { data, error } = await supabase
        .from('report_builder_settings')
        .insert(newSettings)
        .select()
        .single();

      if (error) throw error;
      setSettings({
        ...data,
        chart_color_scheme: Array.isArray(data.chart_color_scheme) ? data.chart_color_scheme as string[] : [],
        data_source_preferences: typeof data.data_source_preferences === 'object' ? data.data_source_preferences as Record<string, any> : {},
      } as ReportBuilderSettings);
    } catch (error) {
      console.error('Error creating default settings:', error);
    }
  };

  const updateSettings = async (updates: Partial<ReportBuilderSettings>) => {
    if (!gym_id || !settings) return;

    try {
      setSaving(true);
      const { data, error } = await supabase
        .from('report_builder_settings')
        .update(updates)
        .eq('gym_id', gym_id)
        .select()
        .single();

      if (error) throw error;

      setSettings({
        ...data,
        chart_color_scheme: Array.isArray(data.chart_color_scheme) ? data.chart_color_scheme as string[] : [],
        data_source_preferences: typeof data.data_source_preferences === 'object' ? data.data_source_preferences as Record<string, any> : {},
      } as ReportBuilderSettings);
      toast({
        title: "Success",
        description: "Settings saved successfully",
      });
    } catch (error) {
      console.error('Error updating settings:', error);
      toast({
        title: "Error",
        description: "Failed to save settings",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const resetToDefaults = async () => {
    if (!gym_id) return;

    try {
      setSaving(true);
      const { data, error } = await supabase
        .from('report_builder_settings')
        .update(defaultSettings)
        .eq('gym_id', gym_id)
        .select()
        .single();

      if (error) throw error;

      setSettings({
        ...data,
        chart_color_scheme: Array.isArray(data.chart_color_scheme) ? data.chart_color_scheme as string[] : [],
        data_source_preferences: typeof data.data_source_preferences === 'object' ? data.data_source_preferences as Record<string, any> : {},
      } as ReportBuilderSettings);
      toast({
        title: "Success",
        description: "Settings reset to defaults",
      });
    } catch (error) {
      console.error('Error resetting settings:', error);
      toast({
        title: "Error",
        description: "Failed to reset settings",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  return {
    settings,
    loading,
    saving,
    updateSettings,
    resetToDefaults,
  };
};
