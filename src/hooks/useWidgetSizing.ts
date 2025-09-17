import { useCallback, useMemo } from 'react';

export interface WidgetSizeConstraints {
  minWidth: number;
  minHeight: number;
  maxHeight?: number;
  aspectRatio?: number;
  contentPadding: number;
  resizeStep: number;
}

export interface WidgetSizingConfig {
  [widgetId: string]: WidgetSizeConstraints;
}

// Content-aware sizing configuration for each widget type
export const WIDGET_SIZING_CONFIG: WidgetSizingConfig = {
  // Stat Cards - compact, fixed height
  total_students: {
    minWidth: 200,
    minHeight: 120,
    maxHeight: 160,
    contentPadding: 24,
    resizeStep: 40,
  },
  classes_this_week: {
    minWidth: 200,
    minHeight: 120,
    maxHeight: 160,
    contentPadding: 24,
    resizeStep: 40,
  },
  monthly_revenue: {
    minWidth: 200,
    minHeight: 120,
    maxHeight: 160,
    contentPadding: 24,
    resizeStep: 40,
  },
  new_enrollments: {
    minWidth: 200,
    minHeight: 120,
    maxHeight: 160,
    contentPadding: 24,
    resizeStep: 40,
  },
  
  // Action widgets - medium height
  quick_actions: {
    minWidth: 300,
    minHeight: 200,
    maxHeight: 400,
    contentPadding: 32,
    resizeStep: 50,
  },
  
  // Info widgets - flexible height
  staff_invitation_code: {
    minWidth: 250,
    minHeight: 180,
    maxHeight: 300,
    contentPadding: 32,
    resizeStep: 50,
  },
  parent_signup_link: {
    minWidth: 400,
    minHeight: 350,
    maxHeight: 600,
    aspectRatio: 16 / 9, // QR codes work better with wider aspect ratio
    contentPadding: 40,
    resizeStep: 60,
  },
  
  // Chart widgets - need space for visualizations
  class_distribution: {
    minWidth: 300,
    minHeight: 280,
    maxHeight: 500,
    aspectRatio: 1, // Pie charts work best as squares
    contentPadding: 32,
    resizeStep: 60,
  },
  top_classes: {
    minWidth: 300,
    minHeight: 280,
    maxHeight: 500,
    contentPadding: 32,
    resizeStep: 60,
  },
  enrollment_trends: {
    minWidth: 300,
    minHeight: 280,
    maxHeight: 500,
    contentPadding: 32,
    resizeStep: 60,
  },
  class_capacity: {
    minWidth: 400,
    minHeight: 120,
    maxHeight: 200,
    contentPadding: 24,
    resizeStep: 40,
  },
};

export const useWidgetSizing = () => {
  // Get sizing constraints for a specific widget
  const getWidgetConstraints = useCallback((widgetId: string): WidgetSizeConstraints => {
    return WIDGET_SIZING_CONFIG[widgetId] || {
      minWidth: 250,
      minHeight: 150,
      contentPadding: 24,
      resizeStep: 50,
    };
  }, []);

  // Calculate grid units from pixel height
  const calculateGridHeight = useCallback((
    pixelHeight: number, 
    rowHeight: number, 
    marginY: number,
    widgetId: string
  ): number => {
    const constraints = getWidgetConstraints(widgetId);
    
    // Ensure minimum height
    const adjustedHeight = Math.max(pixelHeight, constraints.minHeight);
    
    // Ensure maximum height if specified
    const finalHeight = constraints.maxHeight 
      ? Math.min(adjustedHeight, constraints.maxHeight)
      : adjustedHeight;
    
    // Calculate grid units with proper rounding based on resize step
    const gridUnits = Math.max(1, Math.ceil((finalHeight + marginY) / (rowHeight + marginY)));
    
    return gridUnits;
  }, [getWidgetConstraints]);

  // Calculate optimal pixel height from grid units
  const calculatePixelHeight = useCallback((
    gridHeight: number,
    rowHeight: number,
    marginY: number,
    widgetId: string
  ): number => {
    const constraints = getWidgetConstraints(widgetId);
    const pixelHeight = (gridHeight * (rowHeight + marginY)) - marginY;
    
    // Ensure it respects constraints
    const adjustedHeight = Math.max(pixelHeight, constraints.minHeight);
    return constraints.maxHeight 
      ? Math.min(adjustedHeight, constraints.maxHeight)
      : adjustedHeight;
  }, [getWidgetConstraints]);

  // Calculate optimal width based on aspect ratio if specified
  const calculateOptimalWidth = useCallback((
    height: number,
    widgetId: string
  ): number => {
    const constraints = getWidgetConstraints(widgetId);
    
    if (constraints.aspectRatio) {
      return Math.max(height * constraints.aspectRatio, constraints.minWidth);
    }
    
    return constraints.minWidth;
  }, [getWidgetConstraints]);

  // Get resize handle configuration for widget
  const getResizeConfig = useCallback((widgetId: string) => {
    const constraints = getWidgetConstraints(widgetId);
    
    return {
      handles: constraints.aspectRatio ? ['se'] : ['se'],
      lockAspectRatio: !!constraints.aspectRatio,
      minConstraints: [constraints.minWidth, constraints.minHeight],
      maxConstraints: constraints.maxHeight 
        ? [Infinity, constraints.maxHeight] 
        : [Infinity, Infinity],
      resizeStep: constraints.resizeStep,
    };
  }, [getWidgetConstraints]);

  return {
    getWidgetConstraints,
    calculateGridHeight,
    calculatePixelHeight,
    calculateOptimalWidth,
    getResizeConfig,
  };
};