
export interface WidgetPosition {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface WidgetInstance {
  instanceId: string;
  widgetId: string;
  position: WidgetPosition;
  [key: string]: any;
}
