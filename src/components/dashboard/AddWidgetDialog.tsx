
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus } from 'lucide-react';
import { WidgetDefinition, WIDGET_DEFINITIONS } from './WidgetTypes';

interface AddWidgetDialogProps {
  onAddWidget: (widget: WidgetDefinition) => void;
}

export const AddWidgetDialog: React.FC<AddWidgetDialogProps> = ({ onAddWidget }) => {
  const [open, setOpen] = useState(false);

  const handleAddWidget = (widget: WidgetDefinition) => {
    onAddWidget(widget);
    setOpen(false);
  };

  const getWidgetDescription = (title: string) => {
    const descriptions: Record<string, string> = {
      'Quick Stats': 'View key metrics at a glance',
      'Recent Classes': 'See upcoming and recent classes',
      'Student Progress': 'Track student achievements',
      'Revenue Chart': 'Monitor revenue trends',
      'Attendance': 'View attendance statistics',
      'Announcements': 'Display important announcements'
    };
    return descriptions[title] || 'Widget description';
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="h-full min-h-[200px] border-dashed">
          <div className="flex flex-col items-center gap-2">
            <Plus className="h-8 w-8" />
            <span>Add Widget</span>
          </div>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Add Widget to Dashboard</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-96 overflow-y-auto">
          {WIDGET_DEFINITIONS.map((widget) => (
            <Card 
              key={widget.id} 
              className="cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => handleAddWidget(widget)}
            >
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <widget.icon className="h-5 w-5" />
                  {widget.title}
                </CardTitle>
                <CardDescription>
                  {getWidgetDescription(widget.title)}
                </CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
};
