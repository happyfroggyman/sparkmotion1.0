
import { WidgetConfig } from '../DashboardTypes';

export const TotalStudentsWidget: React.FC<{ config: WidgetConfig }> = ({ config }) => (
  <div className="border rounded p-4 bg-white shadow">
    <h3 className="text-lg font-semibold">TOTAL STUDENTS</h3>
    <p className="text-3xl font-bold">{config.count || 0}</p>
    <p className="text-green-500">{config.change || '0%'} vs last month</p>
  </div>
);
