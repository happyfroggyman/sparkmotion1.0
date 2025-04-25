
import React from 'react';
import { Button } from '@/components/ui/button';
import { Plus, X, Save } from 'lucide-react';
import { WidgetDefinition } from './WidgetTypes';
import { WidgetInstance } from '@/types/Dashboard';

interface DashboardEditModeProps {
  widgetInstances: WidgetInstance[];
  availableWidgets: WidgetDefinition[];
  onAddWidget: (widgetId: string) => void;
  onSave: () => void;
  onCancel: () => void;
}

export function DashboardEditMode({ 
  widgetInstances, 
  availableWidgets, 
  onAddWidget, 
  onSave, 
  onCancel 
}: DashboardEditModeProps) {
  console.log('Rendering DashboardEditMode component with:', widgetInstances);
  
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
}

export default DashboardEditMode;
