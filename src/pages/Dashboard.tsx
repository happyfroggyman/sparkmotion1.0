import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Pencil } from 'lucide-react';
import { StatCard } from '@/components/dashboard/widgets/StatCard';
import { QuickActions } from '@/components/dashboard/widgets/QuickActions';
import { InvitationCode } from '@/components/dashboard/widgets/InvitationCode';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Responsive, WidthProvider } from 'react-grid-layout';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';

const ResponsiveGridLayout = WidthProvider(Responsive);

interface WidgetInstance {
  instanceId: string;
  widgetId: string;
  position?: {
    x: number;
    y: number;
    w: number;
    h: number;
  };
}

export default function Dashboard() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [widgetInstances, setWidgetInstances] = useState<WidgetInstance[]>([]);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    const fetchConfig = async () => {
      if (!profile?.id) return;

      try {
        const { data, error } = await supabase
          .from('dashboard_config')
          .select('config')
          .eq('user_id', profile.id)
          .maybeSingle();

        if (error) {
          console.error('Error fetching dashboard config:', error);
          return;
        }

        if (data?.config) {
          setWidgetInstances(data.config as WidgetInstance[]);
        } else {
          // If no configuration found, initialize with default widgets
          setWidgetInstances([
            { instanceId: 'total-students', widgetId: 'total-students', position: { x: 0, y: 0, w: 3, h: 2 } },
            { instanceId: 'classes-this-week', widgetId: 'classes-this-week', position: { x: 3, y: 0, w: 3, h: 2 } },
            { instanceId: 'monthly-revenue', widgetId: 'monthly-revenue', position: { x: 6, y: 0, w: 3, h: 2 } },
            { instanceId: 'new-enrollments', widgetId: 'new-enrollments', position: { x: 9, y: 0, w: 3, h: 2 } },
            { instanceId: 'quick-actions', widgetId: 'quick-actions', position: { x: 0, y: 2, w: 6, h: 4 } },
            { instanceId: 'invitation-code', widgetId: 'invitation-code', position: { x: 6, y: 2, w: 6, h: 4 } },
          ]);
        }
      } catch (error) {
        console.error('Error processing dashboard config:', error);
      }
    };

    fetchConfig();
  }, [profile?.id]);

  const onLayoutChange = async (layout: any) => {
    if (!profile?.id) return;

    // Update widget positions based on layout
    const updatedWidgets = layout.map((item: any) => {
      const widget = widgetInstances.find(w => w.instanceId === item.i);
      return { ...widget, position: { x: item.x, y: item.y, w: item.w, h: item.h } } as WidgetInstance;
    });

    setWidgetInstances(updatedWidgets);

    // Save the new layout to Supabase
    if (isEditing) {
      try {
        const { error } = await supabase
          .from('dashboard_config')
          .upsert({
            user_id: profile.id,
            config: updatedWidgets,
          }, { onConflict: 'user_id' });

        if (error) {
          console.error('Error saving dashboard config:', error);
          toast({
            title: 'Error saving dashboard',
            description: 'Your changes could not be saved. Please try again.',
            variant: 'destructive'
          });
        } else {
          toast({
            title: 'Dashboard saved',
            description: 'Your dashboard layout has been saved successfully.'
          });
        }
      } catch (error) {
        console.error('Error saving config:', error);
      }
    }
  };

  // Generate layout config from widget instances
  const getLayoutItems = () => {
    return widgetInstances.map(widget => ({
      i: widget.instanceId,
      x: widget.position?.x || 0,
      y: widget.position?.y || 0,
      w: widget.position?.w || 4,
      h: widget.position?.h || 4,
      static: !isEditing
    }));
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6 mt-2">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Welcome back, {profile?.first_name || 'Admin'}</p>
        </div>
        <Button variant="outline" onClick={() => setIsEditing(!isEditing)}>
          <Pencil className="h-4 w-4 mr-2" />
          {isEditing ? 'Save Layout' : 'Edit Layout'}
        </Button>
      </div>

      <ResponsiveGridLayout
        className="layout"
        layouts={{ lg: getLayoutItems() }}
        breakpoints={{ lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 }}
        cols={{ lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 }}
        rowHeight={100}
        margin={[16, 16]}
        containerPadding={[0, 0]}
        onLayoutChange={(layout) => onLayoutChange(layout)}
        isDraggable={isEditing}
        isResizable={isEditing}
        useCSSTransforms={true}
      >
        <div key="total-students" className="widget-container">
          <StatCard 
            title="Total Students" 
            value="248" 
            trend={{ value: "12%", isPositive: true }} 
          />
        </div>
        <div key="classes-this-week" className="widget-container">
          <StatCard 
            title="Classes This Week" 
            value="56" 
          />
        </div>
        <div key="monthly-revenue" className="widget-container">
          <StatCard 
            title="Monthly Revenue" 
            value="$28,459" 
            trend={{ value: "8%", isPositive: true }}
          />
        </div>
        <div key="new-enrollments" className="widget-container">
          <StatCard 
            title="New Enrollments" 
            value="32" 
            variant="colored" 
          />
        </div>
        <div key="quick-actions" className="widget-container">
          <QuickActions />
        </div>
        <div key="invitation-code" className="widget-container">
          <InvitationCode />
        </div>
      </ResponsiveGridLayout>
    </DashboardLayout>
  );
}
