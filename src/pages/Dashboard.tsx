
import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Pencil, Save, Plus } from 'lucide-react';
import { availableWidgets, defaultWidgetIds, WidgetDefinition } from '@/components/dashboard/WidgetTypes';
import { AddWidgetDialog } from '@/components/dashboard/AddWidgetDialog';
import { Responsive, WidthProvider } from 'react-grid-layout';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';

// Create a responsive grid layout with width provider
const ResponsiveGridLayout = WidthProvider(Responsive);

// Define the type for the config property
export interface WidgetConfig {
  [key: string]: string | number | boolean | null | WidgetConfig | WidgetConfig[];
}

// Interface for widget instance with unique ID and position
export interface WidgetInstance {
  instanceId: string;
  widgetId: string;
  position?: {
    x: number;
    y: number;
    w: number;
    h: number;
  };
}

// Define dashboard config interface to match Supabase table structure
interface DashboardConfig {
  user_id: string;
  config: WidgetInstance[];
  updated_at: string;
}

const Dashboard = () => {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [widgetInstances, setWidgetInstances] = useState<WidgetInstance[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [isAddingWidget, setIsAddingWidget] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Default layout configuration for all widgets
  const defaultLayout = [
    // First row
    { i: 'total_students', x: 0, y: 0, w: 3, h: 2 },
    { i: 'classes_this_week', x: 3, y: 0, w: 3, h: 2 },
    { i: 'monthly_revenue', x: 6, y: 0, w: 3, h: 2 },
    { i: 'new_enrollments', x: 9, y: 0, w: 3, h: 2 },
    
    // Second row
    { i: 'quick_actions', x: 0, y: 2, w: 6, h: 3 },
    { i: 'staff_invitation_code', x: 6, y: 2, w: 6, h: 2 },
    
    // Third row - explicitly positioned to avoid overlap
    { i: 'parent_signup_link', x: 0, y: 5, w: 4, h: 4 },
    { i: 'class_distribution', x: 4, y: 5, w: 4, h: 4 },
    { i: 'top_classes', x: 8, y: 5, w: 4, h: 4 },
    
    // Fourth row
    { i: 'enrollment_trends', x: 0, y: 9, w: 6, h: 4 },
    { i: 'class_capacity', x: 6, y: 9, w: 6, h: 2 },
    
    // Fifth row
    { i: 'upcoming_classes', x: 0, y: 13, w: 4, h: 3 },
    { i: 'recent_payments', x: 4, y: 13, w: 4, h: 3 },
    { i: 'attendance_summary', x: 8, y: 13, w: 4, h: 3 },
  ];

  // Function to normalize widgetId values (e.g., convert "class-distribution" to "class_distribution")
  const normalizeWidgetId = (widgetId: string): string => {
    return widgetId.toLowerCase().replace(/-/g, '_');
  };

  // Fetch widget configuration from Supabase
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

        let initialWidgets: WidgetInstance[] = [];

        if (data?.config) {
          // Log widgetId values for debugging
          console.log('Supabase config widgetIds:', (data.config as WidgetInstance[]).map(widget => widget.widgetId));

          // Normalize widgetId and apply defaultLayout positions
          initialWidgets = (data.config as WidgetInstance[]).map((widget) => {
            const normalizedWidgetId = normalizeWidgetId(widget.widgetId);
            const defaultPosition = defaultLayout.find(layout => layout.i === normalizedWidgetId);
            
            return {
              ...widget,
              widgetId: normalizedWidgetId, // Normalize the widgetId
              instanceId: widget.instanceId || `${normalizedWidgetId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
              position: widget.position || (defaultPosition ? {
                x: defaultPosition.x,
                y: defaultPosition.y,
                w: defaultPosition.w,
                h: defaultPosition.h
              } : {
                x: 0,
                y: 0,
                w: 4,
                h: 4
              })
            };
          });
        } else {
          // If no configuration found, use the default widgets with defaultLayout positions
          initialWidgets = defaultWidgetIds.map((widgetId) => {
            const normalizedWidgetId = normalizeWidgetId(widgetId);
            const defaultPosition = defaultLayout.find(layout => layout.i === normalizedWidgetId);
            
            if (!defaultPosition) {
              console.warn(`No default position found for widgetId: ${normalizedWidgetId}`);
            }
            
            return {
              instanceId: `${normalizedWidgetId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
              widgetId: normalizedWidgetId,
              position: defaultPosition ? {
                x: defaultPosition.x,
                y: defaultPosition.y,
                w: defaultPosition.w,
                h: defaultPosition.h
              } : {
                x: 0,
                y: 0,
                w: 4,
                h: 4
              }
            };
          });
        }

        console.log('Processed widgets with positions:', initialWidgets);
        setWidgetInstances(initialWidgets);
      } catch (error) {
        console.error('Error processing dashboard config:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchConfig();
  }, [profile?.id]);

  // Save widget configuration to Supabase
  const saveConfig = async () => {
    if (!profile?.id) return;

    try {
      setIsLoading(true);
      console.log('Saving widget configuration:', widgetInstances);

      // Create a properly structured object for the upsert operation
      const dashboardConfig = {
        user_id: profile.id,
        config: JSON.parse(JSON.stringify(widgetInstances)), // Serialize to ensure JSON compatibility
        updated_at: new Date().toISOString()
      };

      const { error } = await supabase
        .from('dashboard_config')
        .upsert(dashboardConfig, {
          onConflict: 'user_id'
        });

      if (error) {
        console.error('Error saving dashboard config:', error);
        toast({
          title: 'Error saving dashboard',
          description: 'Your changes could not be saved. Please try again.',
          variant: 'destructive'
        });
        return;
      }

      toast({
        title: 'Dashboard saved',
        description: 'Your dashboard layout has been saved successfully.'
      });

      setIsEditing(false);
    } catch (error) {
      console.error('Error saving config:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle layout change for the grid
  const onLayoutChange = (layout: any) => {
    console.log("Layout changed:", layout);

    // Update widget instances with new positions from the layout
    const updatedWidgets = widgetInstances.map(widget => {
      const layoutItem = layout.find((item: any) => item.i === widget.instanceId);
      if (layoutItem) {
        return {
          ...widget,
          position: {
            x: layoutItem.x,
            y: layoutItem.y,
            w: layoutItem.w,
            h: layoutItem.h
          }
        };
      }
      return widget;
    });

    setWidgetInstances(updatedWidgets);
  };

  // Add a new widget
  const addWidget = (widgetId: string) => {
    const normalizedWidgetId = normalizeWidgetId(widgetId);
    const defaultPosition = defaultLayout.find(layout => layout.i === normalizedWidgetId);
    
    // Find the maximum y position to place new widget below existing ones
    const maxY = widgetInstances.reduce((max, widget) => {
      const y = (widget.position?.y || 0) + (widget.position?.h || 4);
      return Math.max(max, y);
    }, 0);

    const newInstance: WidgetInstance = {
      instanceId: `${normalizedWidgetId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      widgetId: normalizedWidgetId,
      position: defaultPosition ? {
        x: defaultPosition.x,
        y: defaultPosition.y,
        w: defaultPosition.w,
        h: defaultPosition.h
      } : {
        x: 0,
        y: maxY, // Place below all existing widgets
        w: 4,
        h: 4
      }
    };

    setWidgetInstances([...widgetInstances, newInstance]);
  };

  // Delete a widget
  const deleteWidget = (instanceId: string) => {
    setWidgetInstances(widgetInstances.filter(widget => widget.instanceId !== instanceId));
  };

  // Convert widgets to grid layout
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

  // Map widget instances to their corresponding widget components
  const renderWidgets = () => {
    // For debugging
    console.log('Current widget instances:', widgetInstances);
    console.log('Current layout:', getLayoutItems());

    return widgetInstances.map((instance) => {
      const widget = availableWidgets.find(w => w.id === instance.widgetId);

      if (!widget) {
        console.warn(`Widget not found for widgetId: ${instance.widgetId}`);
        return null;
      }

      return (
        <div key={instance.instanceId} className="widget-container">
          <div className="relative h-full border rounded-lg shadow bg-card">
            {isEditing && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute top-1 right-1 z-10 h-8 w-8 rounded-full bg-background text-muted-foreground hover:bg-destructive hover:text-destructive-foreground"
                onClick={() => deleteWidget(instance.instanceId)}
              >
                <span className="sr-only">Delete widget</span>
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4"><path d="M18 6 6 18"></path><path d="m6 6 12 12"></path></svg>
              </Button>
            )}
            {widget.component}
          </div>
        </div>
      );
    });
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6 mt-2">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Welcome back, {profile?.first_name || 'Admin'}</p>
        </div>

        <div className="flex items-center gap-2">
          {isEditing ? (
            <>
              <Button
                variant="outline"
                onClick={() => setIsAddingWidget(true)}
              >
                <Plus className="h-4 w-4 mr-1" /> Add Widget
              </Button>

              <Button onClick={saveConfig} disabled={isLoading}>
                <Save className="h-4 w-4 mr-1" /> Save Layout
              </Button>
            </>
          ) : (
            <Button variant="outline" onClick={() => setIsEditing(true)}>
              <Pencil className="h-4 w-4 mr-1" /> Edit Dashboard
            </Button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center p-12">
          <div className="text-center">
            <p className="text-muted-foreground">Loading your dashboard...</p>
          </div>
        </div>
      ) : (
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
          preventCollision={true}
        >
          {renderWidgets()}
        </ResponsiveGridLayout>
      )}

      <AddWidgetDialog
        open={isAddingWidget}
        onOpenChange={setIsAddingWidget}
        availableWidgets={availableWidgets}
        onAddWidget={addWidget}
      />
    </DashboardLayout>
  );
};

export default Dashboard;
