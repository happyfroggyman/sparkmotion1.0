
import { useState, useEffect } from 'react';
import { DragDropContext, Droppable, DropResult } from 'react-beautiful-dnd';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Pencil, Save, Plus } from 'lucide-react';
import { availableWidgets, defaultWidgetIds, WidgetDefinition } from '@/components/dashboard/WidgetTypes';
import { DraggableWidget } from '@/components/dashboard/DraggableWidget';
import { AddWidgetDialog } from '@/components/dashboard/AddWidgetDialog';

const Dashboard = () => {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [widgetIds, setWidgetIds] = useState<string[]>(defaultWidgetIds);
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
          // Filter out any invalid widget IDs
          const validWidgetIds = (data.config as string[]).filter(
            id => availableWidgets.some(widget => widget.id === id)
          );
          
          if (validWidgetIds.length > 0) {
            setWidgetIds(validWidgetIds);
          }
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
      
      const { error } = await supabase
        .from('dashboard_config')
        .upsert({ 
          user_id: profile.id, 
          config: widgetIds,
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

  // Handle drag-and-drop reordering
  const onDragEnd = (result: DropResult) => {
    if (!result.destination) return;

    const newWidgetIds = Array.from(widgetIds);
    const [removed] = newWidgetIds.splice(result.source.index, 1);
    newWidgetIds.splice(result.destination.index, 0, removed);
    
    setWidgetIds(newWidgetIds);
  };

  // Add a new widget
  const addWidget = (widgetId: string) => {
    if (!widgetIds.includes(widgetId)) {
      setWidgetIds([...widgetIds, widgetId]);
    }
  };

  // Delete a widget
  const deleteWidget = (widgetId: string) => {
    setWidgetIds(widgetIds.filter(id => id !== widgetId));
  };

  // Map widget IDs to their corresponding widget components
  const renderWidgets = () => {
    return widgetIds.map((id, index) => {
      const widget = availableWidgets.find(w => w.id === id);
      
      if (!widget) return null;
      
      return (
        <DraggableWidget
          key={id}
          id={id}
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
                disabled={availableWidgets.length <= widgetIds.length}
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
              className="space-y-0"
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
        existingWidgetIds={widgetIds}
      />
    </DashboardLayout>
  );
};

export default Dashboard;
