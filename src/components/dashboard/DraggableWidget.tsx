
import React from 'react';
import { Draggable } from '@hello-pangea/dnd';
import { X, GripVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface DraggableWidgetProps {
  id: string;
  index: number;
  children: React.ReactNode;
  isEditing: boolean;
  onDelete: (id: string) => void;
}

export function DraggableWidget({ 
  id, 
  index, 
  children, 
  isEditing, 
  onDelete 
}: DraggableWidgetProps) {
  return (
    <Draggable draggableId={id} index={index} isDragDisabled={!isEditing}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          className={cn(
            "mb-6 relative transition-shadow",
            isEditing && "hover:cursor-move",
            snapshot.isDragging && "shadow-lg ring-2 ring-primary"
          )}
        >
          <Card className={cn(
            "border",
            isEditing && "border-dashed border-primary/50"
          )}>
            {isEditing && (
              <div className="absolute top-0 right-0 z-10 flex items-center gap-1 p-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 rounded-full bg-background text-muted-foreground hover:bg-destructive hover:text-destructive-foreground pointer-events-auto"
                  onClick={() => onDelete(id)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            )}
            
            {isEditing && (
              <div 
                className="absolute top-0 left-0 p-1 z-10"
                {...provided.dragHandleProps}
              >
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 rounded-full cursor-grab bg-background text-muted-foreground hover:text-primary hover:bg-primary/10"
                >
                  <GripVertical className="h-4 w-4" />
                </Button>
              </div>
            )}
            
            <CardContent className={cn(
              "p-0 overflow-hidden",
              isEditing && "opacity-80"
            )}>
              {children}
            </CardContent>
          </Card>
        </div>
      )}
    </Draggable>
  );
}
