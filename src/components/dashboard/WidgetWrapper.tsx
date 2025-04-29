
import React, { useEffect, useState } from 'react';
import { useResizeObserver } from '@/hooks/useResizeObserver';
import { Button } from '@/components/ui/button';

interface WidgetWrapperProps {
  children: React.ReactNode;
  instanceId: string;
  isEditing: boolean;
  rowHeight: number;
  marginY: number;
  onDelete: (instanceId: string) => void;
  onHeightChange: (instanceId: string, height: number) => void;
}

export const WidgetWrapper: React.FC<WidgetWrapperProps> = ({
  children,
  instanceId,
  isEditing,
  rowHeight,
  marginY,
  onDelete,
  onHeightChange
}) => {
  const [contentRef, contentRect] = useResizeObserver<HTMLDivElement>();
  const [lastMeasuredHeight, setLastMeasuredHeight] = useState<number | null>(null);

  useEffect(() => {
    if (contentRect && contentRect.height > 0) {
      const measuredHeight = contentRect.height;
      
      // Only update if the height has changed significantly (more than 10px)
      if (lastMeasuredHeight === null || Math.abs(measuredHeight - lastMeasuredHeight) > 10) {
        setLastMeasuredHeight(measuredHeight);
        
        // Calculate grid units (h) from pixels
        // Formula: h = ceil((height + marginY) / (rowHeight + marginY))
        const calculatedH = Math.max(1, Math.ceil((measuredHeight + marginY) / (rowHeight + marginY)));
        
        // Notify parent component about the height change
        onHeightChange(instanceId, calculatedH);
      }
    }
  }, [contentRect, instanceId, lastMeasuredHeight, marginY, onHeightChange, rowHeight]);

  return (
    <div className="widget-container h-full">
      <div ref={contentRef} className="relative h-full border rounded-lg shadow bg-card overflow-hidden">
        {isEditing && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-1 right-1 z-10 h-8 w-8 rounded-full bg-background text-muted-foreground hover:bg-destructive hover:text-destructive-foreground"
            onClick={() => onDelete(instanceId)}
          >
            <span className="sr-only">Delete widget</span>
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4"><path d="M18 6 6 18"></path><path d="m6 6 12 12"></path></svg>
          </Button>
        )}
        {children}
      </div>
    </div>
  );
};
