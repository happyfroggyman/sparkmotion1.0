
import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useDebounceResizeObserver } from '@/hooks/useDebounceResizeObserver';
import { useWidgetSizing } from '@/hooks/useWidgetSizing';
import { GripVertical, Maximize2, Move } from 'lucide-react';
import { cn } from '@/lib/utils';

interface WidgetWrapperProps {
  children: React.ReactNode;
  isEditing: boolean;
  onDelete?: () => void;
  onHeightChange: (height: number) => void;
  rowHeight: number;
  marginY: number;
  widgetId: string;
  instanceId: string;
}

export const WidgetWrapper: React.FC<WidgetWrapperProps> = ({
  children,
  isEditing,
  onDelete,
  onHeightChange,
  rowHeight,
  marginY,
  widgetId,
  instanceId
}) => {
  const [ref, dimensions] = useDebounceResizeObserver(100);
  const [isHovered, setIsHovered] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const { calculateGridHeight, getWidgetConstraints, getResizeConfig } = useWidgetSizing();
  const resizeStartRef = useRef<{ startHeight: number; startY: number } | null>(null);
  
  // Content-aware height calculation
  useEffect(() => {
    if (dimensions?.height && !isResizing) {
      const calculatedH = calculateGridHeight(dimensions.height, rowHeight, marginY, widgetId);
      
      // Only log in debug mode and debounce to prevent spam
      if (process.env.NODE_ENV === 'development' && Math.random() < 0.01) {
        console.log(`Widget ${widgetId}: ${dimensions.height}px → ${calculatedH} grid units`);
      }
      
      onHeightChange(calculatedH);
    }
  }, [dimensions, rowHeight, marginY, onHeightChange, widgetId, calculateGridHeight, isResizing]);

  // Handle manual resize interaction
  const handleResizeStart = useCallback((e: React.MouseEvent) => {
    if (!isEditing) return;
    
    e.stopPropagation();
    setIsResizing(true);
    
    const startY = e.clientY;
    const startHeight = ref.current?.getBoundingClientRect().height || 0;
    
    resizeStartRef.current = { startHeight, startY };
    
    const handleMouseMove = (e: MouseEvent) => {
      if (!resizeStartRef.current) return;
      
      const deltaY = e.clientY - resizeStartRef.current.startY;
      const newHeight = Math.max(
        getWidgetConstraints(widgetId).minHeight,
        resizeStartRef.current.startHeight + deltaY
      );
      
      const gridHeight = calculateGridHeight(newHeight, rowHeight, marginY, widgetId);
      onHeightChange(gridHeight);
    };
    
    const handleMouseUp = () => {
      setIsResizing(false);
      resizeStartRef.current = null;
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
    
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }, [isEditing, widgetId, getWidgetConstraints, calculateGridHeight, rowHeight, marginY, onHeightChange, ref]);

  const constraints = getWidgetConstraints(widgetId);

  return (
    <div 
      className={cn(
        "widget-container relative transition-all duration-200",
        isEditing && "widget-editing",
        isResizing && "widget-resizing"
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      data-widget-id={widgetId}
      data-instance-id={instanceId}
    >
      <div 
        ref={ref} 
        className={cn(
          "relative h-full rounded-lg shadow-sm bg-card overflow-hidden transition-all duration-300 ease-out",
          isEditing && "ring-2 ring-primary/20 hover:ring-primary/40",
          isHovered && isEditing && "shadow-lg",
          isResizing && "ring-2 ring-primary shadow-2xl"
        )}
      >
        {/* Enhanced drag handle - more prominent in edit mode */}
        {isEditing && (
          <div className="drag-handle absolute top-2 left-2 z-20 p-2 rounded-md bg-background/95 backdrop-blur-sm border border-border shadow-sm hover:bg-accent transition-all duration-200 cursor-move">
            <div className="flex items-center gap-1">
              <Move className="h-3 w-3 text-muted-foreground" />
              <span className="text-xs text-muted-foreground font-medium">{widgetId.replace(/_/g, ' ')}</span>
            </div>
          </div>
        )}
        
        {/* Enhanced resize handle */}
        {isEditing && (
          <div 
            className="absolute bottom-2 right-2 z-20 p-2 rounded-md bg-background/95 backdrop-blur-sm border border-border shadow-sm hover:bg-accent transition-all duration-200 cursor-se-resize group"
            onMouseDown={handleResizeStart}
            title="Drag to resize"
          >
            <Maximize2 className="h-3 w-3 text-muted-foreground group-hover:text-primary transition-colors" />
          </div>
        )}
        
        {/* Delete button with improved styling */}
        {isEditing && onDelete && (
          <button
            type="button"
            className="absolute top-2 right-2 z-20 h-8 w-8 rounded-md bg-background/95 backdrop-blur-sm text-muted-foreground hover:bg-destructive hover:text-destructive-foreground border border-border hover:border-destructive transition-all duration-200 flex items-center justify-center group shadow-sm"
            onClick={onDelete}
            title="Delete widget"
          >
            <span className="sr-only">Delete widget</span>
            <svg 
              xmlns="http://www.w3.org/2000/svg" 
              width="14" 
              height="14" 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="2" 
              strokeLinecap="round" 
              strokeLinejoin="round"
              className="transition-transform duration-200 group-hover:scale-110"
            >
              <path d="M18 6 6 18"></path>
              <path d="m6 6 12 12"></path>
            </svg>
          </button>
        )}
        
        {/* Resize constraints indicator */}
        {isEditing && (isHovered || isResizing) && (
          <div className="absolute bottom-2 left-2 z-20 px-2 py-1 rounded-md bg-background/95 backdrop-blur-sm border border-border shadow-sm">
            <span className="text-xs text-muted-foreground">
              Min: {constraints.minWidth}×{constraints.minHeight}
              {constraints.maxHeight && ` Max H: ${constraints.maxHeight}`}
            </span>
          </div>
        )}
        
        {/* Widget content with improved animations */}
        <div className={cn(
          "h-full transition-all duration-300 rounded-lg overflow-hidden",
          isEditing && "opacity-90 hover:opacity-100",
          !isEditing && "opacity-100"
        )}>
          {children}
        </div>
      </div>
    </div>
  );
};
