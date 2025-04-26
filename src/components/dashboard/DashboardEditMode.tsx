
import React from 'react';
import { Button } from '@/components/ui/button';
import { Plus, X, Save } from 'lucide-react';
import { WidgetInstance } from '@/types/Dashboard';

interface DashboardEditModeProps {
  currentWidgets: WidgetInstance[];
  availableWidgets: WidgetInstance[];
  onAddWidget: (newWidget: WidgetInstance) => void;
  onRemoveWidget: (widgetId: string) => void;
  onClose: () => void;
}

export function DashboardEditMode({ 
  currentWidgets, 
  availableWidgets, 
  onAddWidget, 
  onRemoveWidget, 
  onClose 
}: DashboardEditModeProps) {
  console.log('DashboardEditMode rendering with:', {
    currentWidgets,
    availableWidgets
  });
  
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h2 className="text-xl font-bold">Customize Dashboard</h2>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={onClose}>
            <X className="h-4 w-4 mr-1" /> Cancel
          </Button>
          <Button onClick={onClose}>
            <Save className="h-4 w-4 mr-1" /> Save Layout
          </Button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h3 className="text-lg font-semibold mb-2">Current Widgets</h3>
          <div className="space-y-2">
            {currentWidgets.map((widget) => (
              <div key={widget.instanceId} className="p-3 border rounded-md flex items-center justify-between">
                <div>
                  <p className="font-medium">{widget.widgetId}</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onRemoveWidget(widget.instanceId)}
                >
                  <X className="h-4 w-4 mr-1" /> Remove
                </Button>
              </div>
            ))}
            {currentWidgets.length === 0 && (
              <p className="text-muted-foreground text-center p-4 border rounded-md">
                No widgets added yet. Add some from the right panel.
              </p>
            )}
          </div>
        </div>
        
        <div>
          <h3 className="text-lg font-semibold mb-2">Available Widgets</h3>
          <div className="space-y-2">
            {availableWidgets.map((widget) => {
              const isAdded = currentWidgets.some(w => w.widgetId === widget.id);
              return (
                <div key={widget.id} className="p-3 border rounded-md flex items-center justify-between">
                  <div>
                    <p className="font-medium">{widget.name}</p>
                    <p className="text-sm text-muted-foreground">{widget.description}</p>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => onAddWidget({
                      instanceId: `${widget.id}-${Date.now()}`,
                      widgetId: widget.id,
                      position: { x: 0, y: 0, w: 4, h: 4 }
                    })}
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
}

export default DashboardEditMode;
