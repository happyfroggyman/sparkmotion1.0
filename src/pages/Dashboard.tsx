
import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Pencil, Save, Plus } from 'lucide-react';
import { availableWidgets, defaultWidgetIds, WidgetDefinition } from '@/components/dashboard/WidgetTypes';
import { AddWidgetDialog } from '@/components/dashboard/AddWidgetDialog';
import { Responsive, WidthProvider } from 'react-grid-layout';
import { WidgetWrapper } from '@/components/dashboard/WidgetWrapper';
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
  const rowHeight = 100; // Same as rowHeight prop in ResponsiveGridLayout
  const marginY = 16; // Same as margin[1] prop in ResponsiveGridLayout

  // Default layout configuration for widgets
  const defaultLayout = [
    { i: 'total_students', x: 0, y: 0, w: 3, h: 2 },
    { i: 'classes_this_week', x: 3, y: 0, w: 3, h: 2 },
    { i: 'monthly_revenue', x: 6, y: 0, w: 3, h: 2 },
    { i: 'new_enrollments', x: 9, y: 0, w: 3, h: 2 },
    { i: 'quick_actions', x: 0, y: 2, w: 6, h: 3 },
    { i: 'staff_invitation_code', x: 6, y: 2, w: 6, h: 2 },
    { i: 'parent_signup_link', x: 0, y: 5, w: 12, h: 4 },
    // Additional default positions for other widgets
    { i: 'class_distribution', x: 0, y: 9, w: 4, h: 4 },
    { i: 'top_classes', x: 4, y: 9, w: 4, h: 4 },
    { i: 'enrollment_trends', x: 8, y: 9, w: 4, h: 4 },
    { i: 'class_capacity', x: 0, y: 13, w: 12, h: 2 },
    { i: 'upcoming_classes', x: 0, y: 15, w: 4, h: 4 },
    { i: 'recent_payments', x: 4, y: 15, w: 4, h: 4 },
    { i: 'attendance_summary', x: 8, y: 15, w: 4, h: 4 },
  ];

  // Function to normalize widgetId values (e.g., convert "class-distribution" to "class_distribution")
  const normalizeWidgetId = (widgetId: string): string => {
    return widgetId.toLowerCase().replace(/-/g, '_');
  };

  // Function to calculate the minimum y position to avoid overlap
  const calculateNonOverlappingY = (widgets: WidgetInstance[], currentWidget: WidgetInstance, cols: number) => {
    let maxY = 0;
    const currentX = currentWidget.position?.x || 0;
    const currentW = currentWidget.position?.w || 4;

    widgets.forEach(widget => {
      if (widget.instanceId === currentWidget.instanceId) return;

      const widgetX = widget.position?.x || 0;
      const widgetW = widget.position?.w || 4;
      const widgetY = widget.position?.y || 0;
      const widgetH = widget.position?.h || 4;
      const widgetEndX = widgetX + widgetW;
      const widgetEndY = widgetY + widgetH;

      // Check if there's a horizontal overlap
      if (currentX < widgetEndX && (currentX + currentW) > widgetX) {
        maxY = Math.max(maxY, widgetEndY);
      }
    });

    return maxY;
  };

  // Handle widget height change
  const handleWidgetHeightChange = useCallback((instanceId: string, heightInGridUnits: number) => {
    console.log(`Widget ${instanceId} height changed to ${heightInGridUnits} grid units`);
    
    setWidgetInstances(prevWidgets => {
      const updatedWidgets = prevWidgets.map(widget => {
        if (widget.instanceId === instanceId && widget.position) {
          // Only update if height has actually changed
          if (widget.position.h !== heightInGridUnits) {
            return {
              ...widget,
              position: {
                ...widget.position,
                h: heightInGridUnits
              }
            };
          }
        }
        return widget;
      });

      // If any heights were updated, reposition widgets to prevent overlaps
      const anyHeightChanged = updatedWidgets.some((w, i) => 
        w.position?.h !== prevWidgets[i].position?.h
      );
      
      if (anyHeightChanged) {
        const adjustedWidgets: WidgetInstance[] = [];
        
        // Sort by y position to adjust from top to bottom
        const sortedWidgets = [...updatedWidgets].sort((a, b) => 
          (a.position?.y || 0) - (b.position?.y || 0)
        );
        
        // Reposition widgets to prevent overlap
        sortedWidgets.forEach(widget => {
          const adjustedWidget = { ...widget };
          const minY = calculateNonOverlappingY(adjustedWidgets, adjustedWidget, 12);
          
          if (adjustedWidget.position && adjustedWidget.position.y < minY) {
            adjustedWidget.position.y = minY;
          }
          
          adjustedWidgets.push(adjustedWidget);
        });
        
        return adjustedWidgets;
      }
      
      return updatedWidgets;
    });
  }, []);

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
          // Parse the config data
          let parsedConfig;
          try {
            // Handle both string and object formats from Supabase
            parsedConfig = typeof data.config === 'string' 
              ? JSON.parse(data.config) 
              : data.config;
          } catch (parseError) {
            console.error('Error parsing config data:', parseError);
            parsedConfig = [];
          }

          // Ensure each widget has a unique instanceId and position from defaultLayout
          initialWidgets = parsedConfig.map((widget: any) => {
            const normalizedId = normalizeWidgetId(widget.widgetId);
            const defaultPosition = defaultLayout.find(layout => layout.i === normalizedId);
            
            return {
              ...widget,
              widgetId: normalizedId,
              instanceId: widget.instanceId || `${normalizedId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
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
            const normalizedId = normalizeWidgetId(widgetId);
            const defaultPosition = defaultLayout.find(layout => layout.i === normalizedId);
            
            return {
              instanceId: `${normalizedId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
              widgetId: normalizedId,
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

        // Validate and adjust positions to prevent overlaps
        const adjustedWidgets: WidgetInstance[] = [];
        initialWidgets.forEach(widget => {
          const adjustedWidget = { ...widget };
          const minY = calculateNonOverlappingY(adjustedWidgets, adjustedWidget, 12);
          if (adjustedWidget.position && adjustedWidget.position.y < minY) {
            adjustedWidget.position.y = minY;
          }
          adjustedWidgets.push(adjustedWidget);
        });

        console.log('Processed widgets with adjusted positions:', adjustedWidgets);
        setWidgetInstances(adjustedWidgets);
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

      // Clean the widget instances for JSON serialization
      const cleanWidgets = widgetInstances.map(widget => ({
        instanceId: widget.instanceId,
        widgetId: widget.widgetId,
        position: widget.position
      }));

      // Create a properly structured object for the upsert operation
      const dashboardConfig = {
        user_id: profile.id,
        config: cleanWidgets,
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
  const onLayoutChange = (layout: any, layouts: any) => {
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
    const normalizedId = normalizeWidgetId(widgetId);
    const defaultPosition = defaultLayout.find(layout => layout.i === normalizedId);
    
    const newInstance: WidgetInstance = {
      instanceId: `${normalizedId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      widgetId: normalizedId,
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

    const updatedWidgets = [...widgetInstances, newInstance];
    const adjustedWidgets: WidgetInstance[] = [];
    updatedWidgets.forEach(widget => {
      const adjustedWidget = { ...widget };
      const minY = calculateNonOverlappingY(adjustedWidgets, adjustedWidget, 12);
      if (adjustedWidget.position && adjustedWidget.position.y < minY) {
        adjustedWidget.position.y = minY;
      }
      adjustedWidgets.push(adjustedWidget);
    });

    setWidgetInstances(adjustedWidgets);
  };

  // Delete a widget
  const deleteWidget = (instanceId: string) => {
    const updatedWidgets = widgetInstances.filter(widget => widget.instanceId !== instanceId);
    setWidgetInstances(updatedWidgets);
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

      if (!widget) return null;

      return (
        <WidgetWrapper
          key={instance.instanceId}
          instanceId={instance.instanceId}
          isEditing={isEditing}
          rowHeight={rowHeight}
          marginY={marginY}
          onDelete={deleteWidget}
          onHeightChange={handleWidgetHeightChange}
        >
          {widget.component}
        </WidgetWrapper>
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
          rowHeight={rowHeight}
          margin={[16, 16]}
          containerPadding={[0, 0]}
          onLayoutChange={onLayoutChange}
          isDraggable={isEditing}
          isResizable={isEditing}
          preventCollision={true}
          useCSSTransforms={true}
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
