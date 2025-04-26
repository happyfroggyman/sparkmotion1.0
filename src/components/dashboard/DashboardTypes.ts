
// Define common types for dashboard widgets

export interface WidgetConfig {
  [key: string]: string | number | boolean | null | WidgetConfig | WidgetConfig[];
}

export interface WidgetPosition {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface WidgetInstance {
  instanceId: string;
  widgetId: string;
  position?: WidgetPosition;
}

// Define dashboard config interface to match Supabase table structure
export interface DashboardConfig {
  user_id: string;
  config: WidgetInstance[];
  updated_at: string;
}
