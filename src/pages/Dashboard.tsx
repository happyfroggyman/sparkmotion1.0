
import React, { useState, useEffect } from 'react';
import { DragDropContext, Droppable, DropResult } from '@hello-pangea/dnd';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Pencil, Save, Plus } from 'lucide-react';
import { availableWidgets, defaultWidgetIds, WidgetDefinition } from '@/components/dashboard/WidgetTypes';
import { DraggableWidget } from '@/components/dashboard/DraggableWidget';
import { AddWidgetDialog } from '@/components/dashboard/AddWidgetDialog';

// Interface for widget instance with unique ID and position
interface WidgetInstance {
  instanceId: string;
  widgetId: string;
  position?: {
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

const Dashboard = () => {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [widgetInstances, setWidgetInstances] = useState<WidgetInstance[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [isAddingWidget, setIsAddingWidget] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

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
          // Ensure each widget has a unique instanceId and default position
          const processedWidgets = (data.config as WidgetInstance[]).map((widget, index) => ({
            ...widget,
            instanceId: widget.instanceId || `${widget.widgetId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            position: widget.position || { 
              x: (index % 3) * 4, 
              y: Math.floor(index / 3) * 4, 
              w: 4, 
              h: 4 
            }
          }));
          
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

  // Handle drag-and-drop reordering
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
    
    // Show a toast notification to indicate successful reordering
    toast({
      title: 'Widget reordered',
      description: 'Remember to save your layout to make changes permanent.',
    });
  };

  // Add a new widget
  const addWidget = (widgetId: string) => {
    const newInstance: WidgetInstance = {
      instanceId: `${widgetId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      widgetId,
      position: { 
        x: (widgetInstances.length % 3) * 4, 
        y: Math.floor(widgetInstances.length / 3) * 4, 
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

  // Map widget instances to their corresponding widget components
  const renderWidgets = () => {
    return widgetInstances.map((instance, index) => {
      const widget = availableWidgets.find(w => w.id === instance.widgetId);
      
      if (!widget) return null;
      
      return (
        <DraggableWidget
          key={instance.instanceId}
          id={instance.instanceId}
          index={index}
          isEditing={isEditing}
          onDelete={deleteWidget}
        >
          {widget.component}
        </DraggableWidget>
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

      <DragDropContext onDragEnd={onDragEnd}>
        <Droppable droppableId="dashboard-widgets">
          {(provided) => (
            <div 
              {...provided.droppableProps}
              ref={provided.innerRef}
              className="space-y-6"
            >
              {renderWidgets()}
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      </DragDropContext>
      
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
