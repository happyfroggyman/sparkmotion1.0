
import React, { useEffect } from 'react';
import { useResizeObserver } from '@/hooks/useResizeObserver';

interface WidgetWrapperProps {
  children: React.ReactNode;
  isEditing: boolean;
  onDelete?: () => void;
  onHeightChange: (height: number) => void;
  rowHeight: number;
  marginY: number;
}

export const WidgetWrapper: React.FC<WidgetWrapperProps> = ({
  children,
  isEditing,
  onDelete,
  onHeightChange,
  rowHeight,
  marginY
}) => {
  const [ref, dimensions] = useResizeObserver();
  
  useEffect(() => {
    if (dimensions?.height) {
      // Calculate the equivalent grid height units based on rendered pixel height
      // Formula: h = ceil((renderedHeight + marginY) / (rowHeight + marginY))
      const calculatedH = Math.max(1, Math.ceil((dimensions.height + marginY) / (rowHeight + marginY)));
      
      // Only log in debug mode and debounce to prevent spam
      if (process.env.NODE_ENV === 'development' && Math.random() < 0.01) {
        console.log(`Widget height: ${dimensions.height}px → ${calculatedH} grid units`);
      }
      
      onHeightChange(calculatedH);
    }
  }, [dimensions, rowHeight, marginY, onHeightChange]);

  return (
    <div className="widget-container">
      <div ref={ref} className="relative h-full border rounded-lg shadow bg-card overflow-hidden">
        {isEditing && onDelete && (
          <button
            type="button"
            className="absolute top-1 right-1 z-10 h-8 w-8 rounded-full bg-background text-muted-foreground hover:bg-destructive hover:text-destructive-foreground border-none cursor-pointer flex items-center justify-center"
            onClick={onDelete}
          >
            <span className="sr-only">Delete widget</span>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"></path><path d="m6 6 12 12"></path></svg>
          </button>
        )}
        {children}
      </div>
    </div>
  );
};
