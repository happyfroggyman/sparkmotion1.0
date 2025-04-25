
import React, { useState, useEffect, useRef } from 'react';
import { DragDropContext, Droppable, DropResult } from '@hello-pangea/dnd';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Pencil, Save, Plus, X } from 'lucide-react';
import { availableWidgets, defaultWidgetIds, WidgetDefinition } from '@/components/dashboard/WidgetTypes';
import { DraggableWidget } from '@/components/dashboard/DraggableWidget';
import { AddWidgetDialog } from '@/components/dashboard/AddWidgetDialog';
import { ResponsiveGridLayout } from 'react-grid-layout';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';

// Interface for widget instance with unique ID and position
interface WidgetInstance {
  instanceId: string;
  widgetId: string;
  position: {
    x: number;
    y: number;
    w: number;
    h: number;
  };
  // Add index signature to make it compatible with Json type
  [key: string]: any;
}

// Define dashboard config interface to match Supabase table structure
interface DashboardConfig {
  user_id: string;
  config: WidgetInstance[];
  updated_at: string;
}

// Edit mode component for managing widgets
const DashboardEditMode: React.FC<{
  widgetInstances: WidgetInstance[];
  availableWidgets: WidgetDefinition[];
  onAddWidget: (widgetId: string) => void;
  onSave: () => void;
  onCancel: () => void;
}> = ({ widgetInstances, availableWidgets, onAddWidget, onSave, onCancel }) => {
  console.log('Rendering edit mode with:', widgetInstances);
  
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h2 className="text-xl font-bold">Customize Dashboard</h2>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={onCancel}>
            <X className="h-4 w-4 mr-1" /> Cancel
          </Button>
          <Button onClick={onSave}>
            <Save className="h-4 w-4 mr-1" /> Save Layout
          </Button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h3 className="text-lg font-semibold mb-2">Current Widgets</h3>
          <div className="space-y-2">
            {widgetInstances.map((widget) => {
              const widgetDef = availableWidgets.find(w => w.id === widget.widgetId);
              return (
                <div key={widget.instanceId} className="p-3 border rounded-md flex items-center justify-between">
                  <div>
                    <p className="font-medium">{widgetDef?.name || widget.widgetId}</p>
                    <p className="text-sm text-muted-foreground">{widgetDef?.description || 'Widget'}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        
        <div>
          <h3 className="text-lg font-semibold mb-2">Add Widgets</h3>
          <div className="space-y-2">
            {availableWidgets.map((widget) => {
              const isAdded = widgetInstances.some(w => w.widgetId === widget.id);
              return (
                <div key={widget.id} className="p-3 border rounded-md flex items-center justify-between">
                  <div>
                    <p className="font-medium">{widget.name}</p>
                    <p className="text-sm text-muted-foreground">{widget.description}</p>
                  </div>
                  <Button 
                    variant="outline" 
                    onClick={() => onAddWidget(widget.id)}
                    disabled={isAdded}
                  >
                    <Plus className="h-4 w-4 mr-1" /> 
                    {isAdded ? 'Added' : 'Add'}
                  </Button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

const Dashboard = () => {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [widgetInstances, setWidgetInstances] = useState<WidgetInstance[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [isAddingWidget, setIsAddingWidget] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [containerWidth, setContainerWidth] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  // Update container width on resize
  useEffect(() => {
    const updateWidth = () => {
      if (containerRef.current) {
        setContainerWidth(containerRef.current.offsetWidth);
      }
    };
    
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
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

        if (data?.config) {
          // Ensure each widget has a unique instanceId and position
          const processedWidgets = (data.config as WidgetInstance[]).map((widget) => ({
            ...widget,
            instanceId: widget.instanceId || `${widget.widgetId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            position: widget.position || { 
              x: 0,
              y: 0, 
              w: 4, 
              h: 4 
            }
          }));
          
          console.log('Loaded widgets from Supabase:', processedWidgets);
          setWidgetInstances(processedWidgets);
        } else {
          // If no configuration found, use the default widgets
          const defaultInstances = defaultWidgetIds.map((widgetId, index) => ({
            instanceId: `${widgetId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            widgetId,
            position: { 
              x: (index % 3) * 4, 
              y: Math.floor(index / 3) * 4, 
              w: 4, 
              h: 4 
            }
          }));
          
          console.log('Using default widgets:', defaultInstances);
          setWidgetInstances(defaultInstances);
        }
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
      const dashboardConfig: DashboardConfig = {
        user_id: profile.id,
        config: widgetInstances,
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

  // Handle drag-and-drop reordering with @hello-pangea/dnd
  const onDragEnd = (result: DropResult) => {
    // Dropped outside the list or no destination
    if (!result.destination) return;
    
    // If dropped in the same position, do nothing
    if (result.source.index === result.destination.index) return;

    console.log('Drag end:', result);
    
    // Create a new array to avoid mutating state directly
    const newWidgetInstances = Array.from(widgetInstances);
    
    // Remove the dragged item
    const [removed] = newWidgetInstances.splice(result.source.index, 1);
    
    // Insert the item at the new position
    newWidgetInstances.splice(result.destination.index, 0, removed);
    
    // Update the state with the new order
    setWidgetInstances(newWidgetInstances);
  };

  // Handle grid layout change from react-grid-layout
  const onLayoutChange = (layout: any[]) => {
    console.log('Layout changed:', layout);

    // Update widget positions based on the new layout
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

    setWidgetInstances(updatedWidgets);
    
    // Only show toast when in editing mode and after a delay to prevent too many notifications
    if (isEditing) {
      toast({
        title: 'Layout updated',
        description: 'Remember to save your changes.',
      });
    }
  };

  // Add a new widget
  const addWidget = (widgetId: string) => {
    // Check if the widgetId exists in availableWidgets
    const widgetDefinition = availableWidgets.find(w => w.id === widgetId);
    if (!widgetDefinition) {
      console.error('Invalid widget ID:', widgetId);
      toast({
        title: 'Error adding widget',
        description: 'The selected widget type is invalid.',
        variant: 'destructive'
      });
      return;
    }

    const newInstance: WidgetInstance = {
      instanceId: `${widgetId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      widgetId,
      position: { 
        x: 0,
        y: 0,
        w: 4, 
        h: 4 
      }
    };
    
    setWidgetInstances([...widgetInstances, newInstance]);
    
    toast({
      title: 'Widget added',
      description: 'A new widget has been added to your dashboard.',
    });
  };

  // Delete a widget
  const deleteWidget = (instanceId: string) => {
    setWidgetInstances(widgetInstances.filter(widget => widget.instanceId !== instanceId));
    
    toast({
      title: 'Widget removed',
      description: 'The widget has been removed from your dashboard.',
    });
  };

  // Toggle edit mode
  const toggleEditMode = () => {
    setIsEditing(!isEditing);
    if (isEditing) {
      // Save changes when leaving edit mode
      saveConfig();
    }
  };

  // Cancel edit mode without saving
  const cancelEditMode = () => {
    setIsEditing(false);
    // Reload the original config to discard changes
    if (profile?.id) {
      const fetchConfig = async () => {
        try {
          const { data } = await supabase
            .from('dashboard_config')
            .select('config')
            .eq('user_id', profile.id)
            .maybeSingle();

          if (data?.config) {
            setWidgetInstances(data.config as WidgetInstance[]);
          }
        } catch (error) {
          console.error('Error reloading config:', error);
        }
      };
      
      fetchConfig();
    }
  };

  // Convert widget instances to layout items for react-grid-layout
  const getLayoutItems = () => {
    return widgetInstances.map((widget) => ({
      i: widget.instanceId,
      x: widget.position.x,
      y: widget.position.y,
      w: widget.position.w,
      h: widget.position.h,
    }));
  };

  // Debug logs to diagnose the issue
  console.log('Current widgetInstances:', widgetInstances);
  console.log('Available widgets:', availableWidgets);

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
            <Button variant="outline" onClick={toggleEditMode}>
              <Pencil className="h-4 w-4 mr-1" /> Edit Dashboard
            </Button>
          )}
        </div>
      </div>

      <div ref={containerRef} className="mb-6">
        {isEditing ? (
          <>
            {widgetInstances.length === 0 ? (
              <div className="p-6 text-center border rounded-lg bg-background">
                <p className="text-muted-foreground">No widgets on your dashboard. Click "Add Widget" to begin.</p>
              </div>
            ) : (
              containerWidth > 0 && (
                <ResponsiveGridLayout
                  className="layout"
                  layouts={{ lg: getLayoutItems() }}
                  breakpoints={{ lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 }}
                  cols={{ lg: 12, md: 6, sm: 4, xs: 2, xxs: 1 }}
                  rowHeight={80}
                  width={containerWidth}
                  onLayoutChange={onLayoutChange}
                  isDraggable={isEditing}
                  isResizable={isEditing}
                  margin={[16, 16]}
                  containerPadding={[0, 0]}
                >
                  {widgetInstances.map((instance) => {
                    // Find the widget definition by ID
                    const widgetDef = availableWidgets.find(w => w.id === instance.widgetId);
                    
                    if (!widgetDef) {
                      console.error('Widget definition not found for ID:', instance.widgetId);
                      return (
                        <div key={instance.instanceId} className="border border-red-500 p-4 bg-red-50 rounded">
                          <p>Invalid widget type: {instance.widgetId}</p>
                        </div>
                      );
                    }
                    
                    return (
                      <div key={instance.instanceId} className={`${isEditing ? 'border-dashed border-2 border-primary/50' : ''}`}>
                        <DraggableWidget
                          id={instance.instanceId}
                          index={widgetInstances.indexOf(instance)}
                          isEditing={isEditing}
                          onDelete={deleteWidget}
                        >
                          {widgetDef.component}
                        </DraggableWidget>
                      </div>
                    );
                  })}
                </ResponsiveGridLayout>
              )
            )}
          </>
        ) : (
          <DragDropContext onDragEnd={onDragEnd}>
            <Droppable droppableId="dashboard-widgets">
              {(provided) => (
                <div 
                  {...provided.droppableProps}
                  ref={provided.innerRef}
                  className="space-y-6"
                >
                  {widgetInstances.map((instance, index) => {
                    // Find the widget definition by ID
                    const widgetDef = availableWidgets.find(w => w.id === instance.widgetId);
                    
                    if (!widgetDef) {
                      console.error('Widget definition not found for ID:', instance.widgetId);
                      return (
                        <div key={instance.instanceId} className="border border-red-500 p-4 bg-red-50 rounded">
                          <p>Invalid widget type: {instance.widgetId}</p>
                        </div>
                      );
                    }
                    
                    return (
                      <DraggableWidget
                        key={instance.instanceId}
                        id={instance.instanceId}
                        index={index}
                        isEditing={isEditing}
                        onDelete={deleteWidget}
                      >
                        {widgetDef.component}
                      </DraggableWidget>
                    );
                  })}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </DragDropContext>
        )}
      </div>
      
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
