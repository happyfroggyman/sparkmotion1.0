
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { WidgetDefinition } from './WidgetTypes';
import { WidgetInstance } from '@/types/Dashboard';

interface DashboardEditModeProps {
  currentWidgets: WidgetInstance[];
  availableWidgets: WidgetDefinition[];
  onAddWidget: (widgetId: string) => void;
  onRemoveWidget: (widgetId: string) => void;
  onClose: () => void;
}

export function DashboardEditMode({
  currentWidgets,
  availableWidgets,
  onAddWidget,
  onRemoveWidget,
  onClose,
}: DashboardEditModeProps) {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-semibold">Customize Dashboard</h2>
        <Button onClick={onClose} variant="outline">Done</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardContent className="pt-6">
            <h3 className="text-lg font-semibold mb-4">Current Widgets</h3>
            <ScrollArea className="h-[400px] pr-4">
              <div className="space-y-2">
                {currentWidgets.map((widget) => (
                  <div 
                    key={widget.instanceId} 
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
                    <span className="text-sm font-medium">{widget.widgetId}</span>
                    <Button 
                      variant="destructive" 
                      size="sm"
                      onClick={() => onRemoveWidget(widget.instanceId)}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <h3 className="text-lg font-semibold mb-4">Available Widgets</h3>
            <ScrollArea className="h-[400px] pr-4">
              <div className="space-y-2">
                {availableWidgets.map((widget) => (
                  <div 
                    key={widget.id} 
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
                    <div>
                      <p className="font-medium">{widget.name}</p>
                      <p className="text-sm text-muted-foreground">{widget.description}</p>
                    </div>
                    <Button 
                      size="sm"
                      onClick={() => onAddWidget(widget.id)}
                    >
                      Add
                    </Button>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
