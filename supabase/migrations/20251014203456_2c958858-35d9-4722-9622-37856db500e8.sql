-- Add Phase 4 columns to report_builder_settings
ALTER TABLE public.report_builder_settings
ADD COLUMN IF NOT EXISTS default_email_recipients TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS email_format TEXT DEFAULT 'html',
ADD COLUMN IF NOT EXISTS include_report_link BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS default_chart_type TEXT DEFAULT 'bar',
ADD COLUMN IF NOT EXISTS chart_color_scheme JSONB DEFAULT '["#3b82f6", "#8b5cf6", "#ec4899", "#f59e0b", "#10b981", "#06b6d4"]'::jsonb,
ADD COLUMN IF NOT EXISTS data_source_preferences JSONB DEFAULT '{}'::jsonb;