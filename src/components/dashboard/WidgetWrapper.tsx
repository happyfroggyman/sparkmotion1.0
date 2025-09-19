
import React, { useEffect, useState } from 'react';
import { useDebounceResizeObserver } from '@/hooks/useDebounceResizeObserver';
import { GripVertical } from 'lucide-react';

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
  const [ref, dimensions] = useDebounceResizeObserver(150);
  const [isHovered, setIsHovered] = useState(false);
  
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
    <div 
      className="widget-container" 
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div 
        ref={ref} 
        className="relative h-full rounded-lg shadow-sm bg-card overflow-hidden transition-all duration-300 ease-out hover:shadow-md"
      >
        {/* Drag handle - only visible in edit mode or on hover */}
        {isEditing && (
          <div className="drag-handle absolute top-2 left-2 z-20 p-1.5 rounded-md border border-border/50">
            <GripVertical className="h-3 w-3 text-muted-foreground" />
          </div>
        )}
        
        {/* Delete button with improved styling */}
        {isEditing && onDelete && (
          <button
            type="button"
            className="absolute top-2 right-2 z-20 h-7 w-7 rounded-md bg-background/90 backdrop-blur-sm text-muted-foreground hover:bg-destructive hover:text-destructive-foreground border border-border/50 hover:border-destructive transition-all duration-200 flex items-center justify-center group"
            onClick={onDelete}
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
        
        {/* Widget content with improved animations */}
        <div className={`h-full transition-all duration-300 ${
          isEditing ? 'opacity-90 hover:opacity-100' : 'opacity-100'
        }`}>
          {children}
        </div>
      </div>
    </div>
  );
};
