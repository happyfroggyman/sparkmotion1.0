-- Create custom reports table
CREATE TABLE IF NOT EXISTS public.custom_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id UUID NOT NULL REFERENCES public.gyms(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  report_type TEXT NOT NULL DEFAULT 'custom',
  data_sources JSONB NOT NULL DEFAULT '[]'::jsonb,
  filters JSONB NOT NULL DEFAULT '[]'::jsonb,
  columns JSONB NOT NULL DEFAULT '[]'::jsonb,
  grouping JSONB,
  sorting JSONB,
  chart_config JSONB,
  is_template BOOLEAN NOT NULL DEFAULT false,
  is_favorite BOOLEAN NOT NULL DEFAULT false,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  last_run_at TIMESTAMP WITH TIME ZONE,
  schedule JSONB
);

-- Create saved report results table
CREATE TABLE IF NOT EXISTS public.saved_report_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  custom_report_id UUID NOT NULL REFERENCES public.custom_reports(id) ON DELETE CASCADE,
  gym_id UUID NOT NULL REFERENCES public.gyms(id) ON DELETE CASCADE,
  result_data JSONB NOT NULL,
  generated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  generated_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  parameters JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create report schedules table
CREATE TABLE IF NOT EXISTS public.report_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  custom_report_id UUID NOT NULL REFERENCES public.custom_reports(id) ON DELETE CASCADE,
  gym_id UUID NOT NULL REFERENCES public.gyms(id) ON DELETE CASCADE,
  frequency TEXT NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly', 'quarterly')),
  day_of_week INTEGER CHECK (day_of_week BETWEEN 0 AND 6),
  day_of_month INTEGER CHECK (day_of_month BETWEEN 1 AND 31),
  time_of_day TIME NOT NULL DEFAULT '09:00:00',
  email_recipients TEXT[] NOT NULL DEFAULT '{}',
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_run_at TIMESTAMP WITH TIME ZONE,
  next_run_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.custom_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_report_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_schedules ENABLE ROW LEVEL SECURITY;

-- RLS Policies for custom_reports
CREATE POLICY "Users can view reports for their gym"
  ON public.custom_reports
  FOR SELECT
  USING (gym_id = get_current_user_gym_id());

CREATE POLICY "Users can create reports for their gym"
  ON public.custom_reports
  FOR INSERT
  WITH CHECK (gym_id = get_current_user_gym_id() AND created_by = auth.uid());

CREATE POLICY "Users can update their own reports"
  ON public.custom_reports
  FOR UPDATE
  USING (gym_id = get_current_user_gym_id() AND created_by = auth.uid());

CREATE POLICY "Users can delete their own reports"
  ON public.custom_reports
  FOR DELETE
  USING (gym_id = get_current_user_gym_id() AND created_by = auth.uid());

-- RLS Policies for saved_report_results
CREATE POLICY "Users can view report results for their gym"
  ON public.saved_report_results
  FOR SELECT
  USING (gym_id = get_current_user_gym_id());

CREATE POLICY "Users can create report results for their gym"
  ON public.saved_report_results
  FOR INSERT
  WITH CHECK (gym_id = get_current_user_gym_id() AND generated_by = auth.uid());

CREATE POLICY "Users can delete report results for their gym"
  ON public.saved_report_results
  FOR DELETE
  USING (gym_id = get_current_user_gym_id());

-- RLS Policies for report_schedules
CREATE POLICY "Users can view schedules for their gym"
  ON public.report_schedules
  FOR SELECT
  USING (gym_id = get_current_user_gym_id());

CREATE POLICY "Admins can manage schedules for their gym"
  ON public.report_schedules
  FOR ALL
  USING (gym_id = get_current_user_gym_id() AND get_current_user_role() = 'admin');

-- Create indexes for performance
CREATE INDEX idx_custom_reports_gym_id ON public.custom_reports(gym_id);
CREATE INDEX idx_custom_reports_created_by ON public.custom_reports(created_by);
CREATE INDEX idx_custom_reports_is_template ON public.custom_reports(is_template);
CREATE INDEX idx_saved_report_results_custom_report_id ON public.saved_report_results(custom_report_id);
CREATE INDEX idx_saved_report_results_gym_id ON public.saved_report_results(gym_id);
CREATE INDEX idx_report_schedules_custom_report_id ON public.report_schedules(custom_report_id);
CREATE INDEX idx_report_schedules_next_run_at ON public.report_schedules(next_run_at) WHERE is_active = true;

-- Create updated_at trigger for custom_reports
CREATE TRIGGER update_custom_reports_updated_at
  BEFORE UPDATE ON public.custom_reports
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();