import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { QuickActions } from '@/components/dashboard/QuickActions';
import { StatCard } from '@/components/dashboard/StatCard';
import { WIDGET_DEFINITIONS, WidgetDefinition } from '@/components/dashboard/WidgetTypes';
import { AddWidgetDialog } from '@/components/dashboard/AddWidgetDialog';
import { WidgetWrapper } from '@/components/dashboard/WidgetWrapper';
import { TrialBanner } from '@/components/dashboard/TrialBanner';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Responsive, WidthProvider, Layout } from 'react-grid-layout';
import 'react-grid-layout/css/styles.css';
import 'react-grid-layout/css/resizable.css';

const ResponsiveGridLayout = WidthProvider(Responsive);

interface DashboardConfig {
  i: string;
  x: number;
  y: number;
  w: number;
  h: number;
  minW?: number;
  minH?: number;
  widgetType: string;
}

const initialLayout: DashboardConfig[] = [
  { i: 'quick-stats-initial', x: 0, y: 0, w: 2, h: 2, widgetType: 'quick-stats' },
  { i: 'recent-classes-initial', x: 2, y: 0, w: 3, h: 2, widgetType: 'recent-classes' },
  { i: 'student-progress-initial', x: 0, y: 2, w: 2, h: 2, widgetType: 'student-progress' },
  { i: 'revenue-chart-initial', x: 2, y: 2, w: 4, h: 3, widgetType: 'revenue-chart' },
];

const Dashboard = () => {
  const { user, loading } = useAuth();
  const [layout, setLayout] = useState<DashboardConfig[]>([]);
  const [stats, setStats] = useState({ students: 0, classes: 0, revenue: 0 });
  const [isTrialActive, setIsTrialActive] = useState(false);
  const [breakpoint, setBreakpoint] = useState('lg');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const { data: dashboardConfig, refetch: refetchDashboardConfig } = useQuery(
    ['dashboardConfig', user?.id],
    async () => {
      if (!user?.id) {
        return initialLayout;
      }
      const { data, error } = await supabase
        .from('dashboard_configs')
        .select('config')
        .eq('user_id', user.id)
        .single();

      if (error) {
        console.error('Error fetching dashboard config:', error);
        return initialLayout;
      }

      if (data && data.config) {
        return data.config as DashboardConfig[];
      } else {
        return initialLayout;
      }
    },
    {
      initialData: initialLayout,
      enabled: !!user?.id,
    }
  );

  useEffect(() => {
    if (dashboardConfig) {
      setLayout(dashboardConfig);
    }
  }, [dashboardConfig]);

  useEffect(() => {
    const fetchStats = async () => {
      if (!user?.id) return;
      try {
        const { data: studentsData, error: studentsError } = await supabase
          .from('students')
          .select('count(*) as total')
          .eq('user_id', user.id)
          .single();

        const { data: classesData, error: classesError } = await supabase
          .from('classes')
          .select('count(*) as total')
          .eq('user_id', user.id)
          .single();

        const { data: revenueData, error: revenueError } = await supabase
          .from('payments')
          .select('sum(amount) as total')
          .eq('user_id', user.id)
          .single();

        if (studentsError || classesError || revenueError) {
          console.error('Error fetching stats:', studentsError, classesError, revenueError);
          return;
        }

        setStats({
          students: studentsData?.total || 0,
          classes: classesData?.total || 0,
          revenue: revenueData?.total || 0,
        });
      } catch (error) {
        console.error('Unexpected error fetching stats:', error);
      }
    };

    fetchStats();
  }, [user?.id]);

  useEffect(() => {
    const checkTrial = async () => {
      if (!user?.id) return;
      const { data: subscription, error } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error) {
        console.error('Error fetching subscription:', error);
        return;
      }

      if (subscription && subscription.trial_ends_at) {
        const trialEndDate = new Date(subscription.trial_ends_at);
        setIsTrialActive(trialEndDate > new Date());
      } else {
        setIsTrialActive(false);
      }
    };

    checkTrial();
  }, [user?.id]);

  const handleLayoutChange = (newLayout: Layout[]) => {
    const updatedLayout = newLayout.map(item => ({
      i: item.i,
      x: item.x,
      y: item.y,
      w: item.w,
      h: item.h,
      minW: (layout.find(widget => widget.i === item.i) as any)?.minW,
      minH: (layout.find(widget => widget.i === item.i) as any)?.minH,
      widgetType: (layout.find(widget => widget.i === item.i) as any)?.widgetType,
    }));
    setLayout(updatedLayout as DashboardConfig[]);
    saveDashboardConfig(updatedLayout as DashboardConfig[]);
  };

  const saveDashboardConfig = async (config: DashboardConfig[]) => {
    if (!user?.id) return;
    try {
      const { data, error } = await supabase
        .from('dashboard_configs')
        .upsert(
          { user_id: user.id, config: config },
          { onConflict: 'user_id' }
        )
        .select();

      if (error) {
        console.error('Error saving dashboard config:', error);
        toast.error('Failed to save dashboard configuration.');
      } else {
        console.log('Dashboard config saved successfully:', data);
      }
    } catch (error) {
      console.error('Unexpected error saving dashboard config:', error);
      toast.error('Unexpected error saving dashboard configuration.');
    }
  };

  const handleBreakpointChange = (newBreakpoint: string) => {
    setBreakpoint(newBreakpoint);
  };

  const handleAddWidget = (widget: WidgetDefinition) => {
    console.log('Adding widget:', widget.id);
    const newWidget = {
      i: `${widget.id}-${Date.now()}`,
      x: 0,
      y: 0,
      w: widget.defaultWidth || 2,
      h: widget.defaultHeight || 2,
      minW: widget.minWidth || 1,
      minH: widget.minHeight || 1,
      widgetType: widget.id,
    };

    setLayout([...layout, newWidget]);
    saveDashboardConfig([...layout, newWidget]);
    toast.success(`${widget.title} widget added to dashboard`);
  };

  const removeItem = (itemId: string) => {
    const updatedLayout = layout.filter(item => item.i !== itemId);
    setLayout(updatedLayout);
    saveDashboardConfig(updatedLayout);
    toast.success('Widget removed from dashboard');
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <DashboardLayout>
      {isTrialActive && <TrialBanner />}
      <div className="flex flex-col gap-4">
        <QuickActions />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard label="Students" value={stats.students} />
          <StatCard label="Classes" value={stats.classes} />
          <StatCard label="Revenue" value={stats.revenue} />
        </div>

        <ResponsiveGridLayout
          className="layout"
          layouts={{ [breakpoint]: layout }}
          breakpoints={{ lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 }}
          cols={{ lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 }}
          rowHeight={100}
          onLayoutChange={handleLayoutChange}
          onBreakpointChange={handleBreakpointChange}
          draggableHandle=".drag-handle"
        >
          {layout.map((item) => (
            <div key={item.i} className="widget-container">
              <WidgetWrapper
                widgetId={item.widgetType}
                removeItem={() => removeItem(item.i)}
              />
            </div>
          ))}
          <div key="add-widget" className="widget-container">
            <AddWidgetDialog onAddWidget={handleAddWidget} />
          </div>
        </ResponsiveGridLayout>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;
