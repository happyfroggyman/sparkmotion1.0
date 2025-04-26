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
import { DashboardEditMode } from '@/components/dashboard/DashboardEditMode';
import { AddWidgetDialog } from '@/components/dashboard/AddWidgetDialog';
import { ResponsiveGridLayout } from 'react-grid-layout';
import { WidgetInstance } from '@/types/Dashboard';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';

class ErrorBoundary extends React.Component<{children: React.ReactNode}, {hasError: boolean}> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("Error caught by boundary:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return <div className="p-4 border border-red-300 bg-red-50 rounded-md">
        <h3 className="text-lg font-semibold text-red-800">Something went wrong rendering this component</h3>
        <p className="text-red-600">Please try refreshing the page or contact support if the issue persists.</p>
      </div>;
    }

    return this.props.children;
  }
}

export default function Dashboard() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [widgetInstances, setWidgetInstances] = useState<WidgetInstance[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [isAddingWidget, setIsAddingWidget] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [containerWidth, setContainerWidth] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  console.log('Dashboard rendering, isEditing:', isEditing);
  console.log('DashboardEditMode component available:', typeof DashboardEditMode === 'function');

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

  const saveConfig = async () => {
    if (!profile?.id) return;
    
    try {
      setIsLoading(true);
      
      console.log('Saving widget configuration:', widgetInstances);
      
      const { error } = await supabase
        .from('dashboard_config')
        .upsert({ 
          user_id: profile.id,
          config: widgetInstances,
          updated_at: new Date().toISOString()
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

  const onDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    
    if (result.source.index === result.destination.index) return;

    console.log('Drag end:', result);
    
    const newWidgetInstances = Array.from(widgetInstances);
    
    const [removed] = newWidgetInstances.splice(result.source.index, 1);
    
    newWidgetInstances.splice(result.destination.index, 0, removed);
    
    setWidgetInstances(newWidgetInstances);
  };

  const onLayoutChange = (layout: any[]) => {
    console.log('Layout changed:', layout);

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
  };

  const handleAddWidget = (widgetId: string) => {
    const widgetDef = availableWidgets.find(w => w.id === widgetId);
    if (!widgetDef) return;

    const newInstance: WidgetInstance = {
      instanceId: `${widgetId}-${Date.now()}`,
      widgetId,
      position: { 
        x: 0, 
        y: widgetInstances.length * 2, 
        w: 4, 
        h: 4 
      }
    };
    
    setWidgetInstances([...widgetInstances, newInstance]);
  };

  const deleteWidget = (instanceId: string) => {
    setWidgetInstances(widgetInstances.filter(widget => widget.instanceId !== instanceId));
    
    toast({
      title: 'Widget removed',
      description: 'The widget has been removed from your dashboard.',
    });
  };

  const toggleEditMode = () => {
    console.log('Toggling edit mode, current state:', isEditing);
    console.log('DashboardEditMode component check before toggle:', typeof DashboardEditMode === 'function');
    
    setIsEditing(!isEditing);
    
    if (isEditing) {
      saveConfig();
    }
  };

  const cancelEditMode = () => {
    setIsEditing(false);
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

  const getLayoutItems = () => {
    return widgetInstances.map((widget) => ({
      i: widget.instanceId,
      x: widget.position.x,
      y: widget.position.y,
      w: widget.position.w,
      h: widget.position.h,
    }));
  };

  console.log('Current widgetInstances:', widgetInstances);
  console.log('Available widgets:', availableWidgets);
  console.log('DashboardEditMode component available:', typeof DashboardEditMode === 'function');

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

      <ErrorBoundary>
        <div ref={containerRef} className="mb-6">
          {isEditing ? (
            <DashboardEditMode
              currentWidgets={widgetInstances}
              availableWidgets={availableWidgets}
              onAddWidget={handleAddWidget}
              onRemoveWidget={deleteWidget}
              onClose={toggleEditMode}
            />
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
      </ErrorBoundary>
      
      <AddWidgetDialog
        open={isAddingWidget}
        onOpenChange={setIsAddingWidget}
        availableWidgets={availableWidgets}
        onAddWidget={addWidget}
      />
    </DashboardLayout>
  );
}
