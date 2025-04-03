
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { WidgetDefinition } from './WidgetTypes';
import { PlusCircle } from 'lucide-react';

interface AddWidgetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  availableWidgets: WidgetDefinition[];
  onAddWidget: (widgetId: string) => void;
  existingWidgetIds: string[];
}

export function AddWidgetDialog({
  open,
  onOpenChange,
  availableWidgets,
  onAddWidget,
  existingWidgetIds
}: AddWidgetDialogProps) {
  // Filter out widgets that are already added
  const availableToAdd = availableWidgets.filter(
    widget => !existingWidgetIds.includes(widget.id)
  );

  // If no widgets available, don't show anything
  if (availableToAdd.length === 0) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Add Widget</DialogTitle>
          <DialogDescription>
            Choose a widget to add to your dashboard
          </DialogDescription>
        </DialogHeader>
        
        <ScrollArea className="max-h-[60vh]">
          <div className="space-y-4 p-1">
            {availableToAdd.map((widget) => (
              <div 
                key={widget.id}
                className="flex flex-col border rounded-lg p-4 hover:border-primary transition-colors"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-medium">{widget.name}</h3>
                    <p className="text-sm text-muted-foreground">{widget.description}</p>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => {
                      onAddWidget(widget.id);
                      onOpenChange(false);
                    }}
                  >
                    <PlusCircle className="h-4 w-4 mr-1" /> Add
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
