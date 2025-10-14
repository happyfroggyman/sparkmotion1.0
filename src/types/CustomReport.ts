// Report configuration types for custom report builder

export type AggregationType = 'sum' | 'avg' | 'count' | 'min' | 'max' | 'none';
export type FormatType = 'currency' | 'percentage' | 'number' | 'date' | 'text';
export type FilterOperator = 
  | 'equals' 
  | 'not_equals' 
  | 'greater_than' 
  | 'less_than' 
  | 'between' 
  | 'in' 
  | 'like' 
  | 'is_null' 
  | 'is_not_null';
export type LogicalOperator = 'AND' | 'OR';
export type ChartType = 'bar' | 'line' | 'pie' | 'area' | 'scatter';
export type ReportType = 'enrollment' | 'revenue' | 'attendance' | 'performance' | 'financial' | 'custom';
export type ScheduleFrequency = 'daily' | 'weekly' | 'monthly' | 'quarterly';

export interface ReportColumn {
  table: string;
  field: string;
  alias?: string;
  aggregation?: AggregationType;
  format?: FormatType;
}

export interface ReportFilter {
  table: string;
  field: string;
  operator: FilterOperator;
  value: any;
  logicalOperator?: LogicalOperator;
}

export interface ReportGrouping {
  table: string;
  field: string;
  aggregations: ReportColumn[];
}

export interface ReportSorting {
  field: string;
  direction: 'asc' | 'desc';
}

export interface ChartConfig {
  type: ChartType;
  xAxis: string;
  yAxis: string | string[];
  colors?: string[];
  title?: string;
}

export interface CustomReportConfig {
  id?: string;
  gym_id?: string;
  name: string;
  description?: string;
  report_type: ReportType;
  data_sources: string[];
  columns: ReportColumn[];
  filters: ReportFilter[];
  grouping?: ReportGrouping;
  sorting?: ReportSorting[];
  chart_config?: ChartConfig;
  is_template?: boolean;
  is_favorite?: boolean;
  created_by?: string;
  created_at?: string;
  updated_at?: string;
  last_run_at?: string;
  schedule?: ReportSchedule;
}

export interface ReportSchedule {
  frequency: ScheduleFrequency;
  day_of_week?: number; // 0-6 for weekly
  day_of_month?: number; // 1-31 for monthly
  time_of_day: string; // HH:MM format
  email_recipients: string[];
  is_active: boolean;
}

export interface SavedReportResult {
  id: string;
  custom_report_id: string;
  gym_id: string;
  result_data: any;
  generated_at: string;
  generated_by: string;
  parameters?: any;
  created_at: string;
}

// Available data sources with their fields
export interface DataSourceField {
  name: string;
  type: 'text' | 'number' | 'date' | 'boolean' | 'uuid';
  label: string;
}

export interface DataSource {
  table: string;
  label: string;
  fields: DataSourceField[];
  relationships?: {
    table: string;
    foreignKey: string;
    primaryKey: string;
  }[];
}

// Pre-built report templates
export interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  category: 'financial' | 'student' | 'staff' | 'operational';
  icon: string;
  config: Omit<CustomReportConfig, 'id' | 'gym_id' | 'created_by'>;
}
