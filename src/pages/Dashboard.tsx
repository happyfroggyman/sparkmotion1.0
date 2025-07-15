import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Pencil, Save, Plus } from 'lucide-react';
import { availableWidgets, WidgetDefinition } from '@/components/dashboard/WidgetTypes';
import { AddWidgetDialog } from '@/components/dashboard/AddWidgetDialog';
import { Responsive, WidthProvider, Layout } from 'react-grid-layout';
import { WidgetWrapper } from '@/components/dashboard/WidgetWrapper';
import { TrialBanner } from '@/components/dashboard/TrialBanner';
import { useSubscriptionInfo } from '@/hooks/useSubscriptionInfo';
import QRCode from 'qrcode.react';
import 'react-grid-layout/css/styles.css';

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

// Default widget IDs that should be included for new accounts
const defaultWidgetIds = [
  'total_students',
  'classes_this_week', 
  'monthly_revenue',
  'new_enrollments',
  'quick_actions',
  'staff_invitation_code',
  'parent_signup_link',
  'class_distribution',
  'top_classes',
  'enrollment_trends',
  'class_capacity'
];

const Dashboard = () => {
  const { profile } = useAuth();
  const { toast } = useToast();
  const { subscriptionInfo, loading: subscriptionLoading } = useSubscriptionInfo();
  const [widgetInstances, setWidgetInstances] = useState<WidgetInstance[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [isAddingWidget, setIsAddingWidget] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  
  // Grid layout configuration constants
  const rowHeight = 100;
  const margin = [16, 16];
  const marginY = margin[1];

  // Default layout configuration for widgets - this is now the standard default
  const defaultLayout = [
    { i: 'total_students', x: 0, y: 0, w: 3, h: 2 },
    { i: 'classes_this_week', x: 3, y: 0, w: 3, h: 2 },
    { i: 'monthly_revenue', x: 6, y: 0, w: 3, h: 2 },
    { i: 'new_enrollments', x: 9, y: 0, w: 3, h: 2 },
    { i: 'quick_actions', x: 0, y: 2, w: 6, h: 3 },
    { i: 'staff_invitation_code', x: 6, y: 2, w: 6, h: 2 },
    { i: 'parent_signup_link', x: 0, y: 5, w: 12, h: 5 },
    { i: 'class_distribution', x: 0, y: 10, w: 4, h: 4 },
    { i: 'top_classes', x: 4, y: 10, w: 4, h: 4 },
    { i: 'enrollment_trends', x: 8, y: 10, w: 4, h: 4 },
    { i: 'class_capacity', x: 0, y: 14, w: 12, h: 2 }
  ];

  // Function to create default widget instances for new accounts
  const createDefaultWidgetInstances = (): WidgetInstance[] => {
    return defaultWidgetIds.map((widgetId, index) => {
      const normalizedWidgetId = normalizeWidgetId(widgetId);
      const defaultPosition = defaultLayout.find(layout => layout.i === normalizedWidgetId);
      
      return {
        instanceId: `${normalizedWidgetId}-${Date.now()}-${index}`,
        widgetId: normalizedWidgetId,
        position: defaultPosition ? {
          x: defaultPosition.x,
          y: defaultPosition.y,
          w: defaultPosition.w,
          h: defaultPosition.h
        } : {
          x: (index % 3) * 4,
          y: Math.floor(index / 3) * 4,
          w: 4,
          h: 4
        }
      };
    });
  };

  // Function to normalize widgetId values
  const normalizeWidgetId = (widgetId: string): string => {
    // First convert dashes to underscores
    let normalized = widgetId.toLowerCase().replace(/-/g, '_');
    
    // Then handle special case conversions
    switch (normalized) {
      case 'stats':
        return 'total_students';
      case 'quick_actions':
      case 'quick-actions':
        return 'quick_actions';
      case 'staff_invitation':
      case 'staff-invitation':
        return 'staff_invitation_code';
      case 'parent_signup':
      case 'parent-signup':
        return 'parent_signup_link';
      default:
        return normalized;
    }
  };

  // Function to check and prevent overlaps in the layout
  const preventOverlaps = (widgets: WidgetInstance[]): WidgetInstance[] => {
    // Sort by y position first, then by x
    const sortedWidgets = [...widgets].sort((a, b) => {
      const yA = a.position?.y || 0;
      const yB = b.position?.y || 0;
      
      if (yA === yB) {
        return (a.position?.x || 0) - (b.position?.x || 0);
      }
      
      return yA - yB;
    });
    
    // Keep track of taken spaces
    const grid: { [key: string]: boolean } = {};
    const adjustedWidgets: WidgetInstance[] = [];
    
    sortedWidgets.forEach(widget => {
      const x = widget.position?.x || 0;
      let y = widget.position?.y || 0;
      const w = widget.position?.w || 4;
      const h = widget.position?.h || 4;
      
      // Find the first available y position
      let newY = y;
      let foundSpace = false;
      
      while (!foundSpace) {
        foundSpace = true;
        
        // Check if this space is available
        for (let xi = x; xi < x + w; xi++) {
          for (let yi = newY; yi < newY + h; yi++) {
            if (grid[`${xi},${yi}`]) {
              foundSpace = false;
              break;
            }
          }
          if (!foundSpace) break;
        }
        
        if (!foundSpace) {
          newY++;
        }
      }
      
      // Mark the space as taken
      for (let xi = x; xi < x + w; xi++) {
        for (let yi = newY; yi < newY + h; yi++) {
          grid[`${xi},${yi}`] = true;
        }
      }
      
      adjustedWidgets.push({
        ...widget,
        position: {
          ...(widget.position || { x: 0, y: 0, w: 4, h: 4 }),
          y: newY
        }
      });
    });
    
    return adjustedWidgets;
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
          // Parse existing config data
          let configData: WidgetInstance[] = [];
          try {
            configData = Array.isArray(data.config) 
              ? data.config as unknown as WidgetInstance[]
              : typeof data.config === 'string' 
                ? JSON.parse(data.config) 
                : [];
          } catch (e) {
            console.error('Error parsing config data:', e);
            configData = [];
          }
          
          console.log('Fetched widget data:', configData);
          
          // Normalize widget IDs and apply default positions
          initialWidgets = configData.map(widget => {
            const normalizedWidgetId = normalizeWidgetId(widget.widgetId);
            const defaultPosition = defaultLayout.find(layout => layout.i === normalizedWidgetId);
            
            return {
              ...widget,
              widgetId: normalizedWidgetId,
              instanceId: widget.instanceId || `${normalizedWidgetId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
              position: widget.position || defaultPosition && {
                x: defaultPosition.x,
                y: defaultPosition.y,
                w: defaultPosition.w,
                h: defaultPosition.h
              } || {
                x: 0, y: 0, w: 4, h: 4
              }
            };
          });
        } else {
          // No existing config - create default layout for new accounts
          console.log('No existing config found, creating default widget layout');
          initialWidgets = createDefaultWidgetInstances();
          
          // Save the default configuration immediately for new accounts
          console.log('Saving default configuration for new account');
          const { error: saveError } = await supabase
            .from('dashboard_config')
            .upsert({
              user_id: profile.id,
              config: initialWidgets as unknown as any,
              updated_at: new Date().toISOString()
            }, {
              onConflict: 'user_id'
            });
            
          if (saveError) {
            console.error('Error saving default dashboard config:', saveError);
          } else {
            console.log('Default dashboard configuration saved successfully');
          }
        }
        
        // Adjust positions to prevent overlaps
        const adjustedWidgets = preventOverlaps(initialWidgets);
        console.log('Final processed widgets:', adjustedWidgets);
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
      
      // Create a properly structured object for the upsert operation
      const dashboardConfig = {
        user_id: profile.id,
        config: widgetInstances,
        updated_at: new Date().toISOString()
      };
      
      const { error } = await supabase
        .from('dashboard_config')
        .upsert({
          user_id: dashboardConfig.user_id,
          config: dashboardConfig.config as unknown as any,
          updated_at: dashboardConfig.updated_at
        }, {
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
  const onLayoutChange = (layout: Layout[]) => {
    if (!layout || layout.length === 0) return;
    
    const updatedWidgets = widgetInstances.map(widget => {
      const layoutItem = layout.find(item => item.i === widget.instanceId);
      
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
    
    // Prevent overlaps when the layout changes
    const adjustedWidgets = preventOverlaps(updatedWidgets);
    setWidgetInstances(adjustedWidgets);
  };

  // Handle widget height changes
  const handleWidgetHeightChange = useCallback((instanceId: string, height: number) => {
    console.log(`Widget height change: ${instanceId} -> ${height}`);
    
    setWidgetInstances(prev => {
      const updated = prev.map(widget => {
        if (widget.instanceId === instanceId && widget.position) {
          // Only update if the height has actually changed
          if (widget.position.h !== height) {
            console.log(`Updating widget ${widget.widgetId} height from ${widget.position.h} to ${height}`);
            return {
              ...widget,
              position: {
                ...widget.position,
                h: height
              }
            };
          }
        }
        return widget;
      });
      
      // No need to run preventOverlaps on every height change
      // That will be done when the layout actually changes via onLayoutChange
      return updated;
    });
  }, []);

  // Add a new widget
  const addWidget = (widgetId: string) => {
    console.log(`Adding widget with ID: ${widgetId}`);
    
    // First normalize the widget ID
    const normalizedWidgetId = normalizeWidgetId(widgetId);
    console.log(`Normalized widget ID: ${normalizedWidgetId}`);
    
    // Get the default position for this widget
    const defaultPosition = defaultLayout.find(layout => layout.i === normalizedWidgetId);
    console.log('Default position:', defaultPosition);
    
    // Check if widget exists in availableWidgets
    const widgetExists = availableWidgets.some(w => normalizeWidgetId(w.id) === normalizedWidgetId);
    console.log(`Widget exists in availableWidgets: ${widgetExists}`);
    
    // All available widget IDs for debugging
    console.log('Available widget IDs:', availableWidgets.map(w => w.id));
    
    if (!widgetExists) {
      console.error(`Widget with ID ${normalizedWidgetId} not found in availableWidgets`);
      toast({
        title: 'Error adding widget',
        description: `Widget ${widgetId} could not be found`,
        variant: 'destructive'
      });
      return;
    }
    
    const newInstance: WidgetInstance = {
      instanceId: `${normalizedWidgetId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      widgetId: normalizedWidgetId,
      position: defaultPosition ? {
        x: defaultPosition.x,
        y: defaultPosition.y,
        w: defaultPosition.w,
        h: defaultPosition.h
      } : {
        x: (widgetInstances.length % 3) * 4,
        y: Math.floor(widgetInstances.length / 3) * 4,
        w: 4,
        h: 4
      }
    };
    
    // Add the widget and prevent any overlaps
    const updatedWidgets = [...widgetInstances, newInstance];
    const adjustedWidgets = preventOverlaps(updatedWidgets);
    console.log('New widget instance:', newInstance);
    console.log('Adjusted widgets after adding:', adjustedWidgets);
    setWidgetInstances(adjustedWidgets);
  };

  // Delete a widget
  const deleteWidget = (instanceId: string) => {
    const updatedWidgets = widgetInstances.filter(widget => widget.instanceId !== instanceId);
    const adjustedWidgets = preventOverlaps(updatedWidgets);
    setWidgetInstances(adjustedWidgets);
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

  // Render widgets with height measurement
  const renderWidgets = () => {
    console.log('Rendering widgets:', widgetInstances.length);
    
    return widgetInstances.map((instance) => {
      // Find the widget definition by ID - handle normalization
      const widget = availableWidgets.find(w => normalizeWidgetId(w.id) === instance.widgetId);
      
      if (!widget) {
        console.warn(`No widget found with ID: ${instance.widgetId}`);
        return null;
      }
      
      console.log(`Rendering widget: ${instance.widgetId}, instanceId: ${instance.instanceId}`);
      
      // Handle QuickActions widget specifically to ensure proper navigation
      let widgetComponent = widget.component;
      if (instance.widgetId === 'quick_actions') {
        console.log('Rendering QuickActions widget without any overrides');
        widgetComponent = widget.component; // Use the component as-is, no onScheduleClass prop
      }
      
      return (
        <div key={instance.instanceId}>
          <WidgetWrapper
            isEditing={isEditing}
            onDelete={() => deleteWidget(instance.instanceId)}
            onHeightChange={(height) => handleWidgetHeightChange(instance.instanceId, height)}
            rowHeight={rowHeight}
            marginY={marginY}
          >
            {widgetComponent}
          </WidgetWrapper>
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
      
      {/* Trial Banner */}
      {!subscriptionLoading && subscriptionInfo.status === 'trialing' && subscriptionInfo.daysLeft !== undefined && (
        <TrialBanner daysLeft={subscriptionInfo.daysLeft} />
      )}
      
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
          margin={margin}
          containerPadding={[0, 0]}
          onLayoutChange={onLayoutChange}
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
