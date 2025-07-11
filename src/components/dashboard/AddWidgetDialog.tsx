
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { WIDGET_DEFINITIONS } from './WidgetTypes';

interface AddWidgetDialogProps {
  onAddWidget: (widgetType: string, widgetId: string) => void;
}

const AddWidgetDialog = ({ onAddWidget }: AddWidgetDialogProps) => {
  const [open, setOpen] = useState(false);

  const handleAddWidget = (widgetType: string) => {
    const widgetId = `${widgetType}-${Date.now()}`;
    onAddWidget(widgetType, widgetId);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Plus className="h-4 w-4" />
          Add Widget
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add Widget</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          {Object.entries(WIDGET_DEFINITIONS).map(([key, widget]) => (
            <Button
              key={key}
              variant="outline"
              className="justify-start gap-3 h-auto p-4"
              onClick={() => handleAddWidget(key)}
            >
              <widget.icon className="h-5 w-5" />
              <div className="text-left">
                <div className="font-medium">{widget.title}</div>
              </div>
            </Button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AddWidgetDialog;
