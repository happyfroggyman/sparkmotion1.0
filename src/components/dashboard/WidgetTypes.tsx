
import { LucideIcon, BarChart3, Users, Clock, DollarSign, Calendar, Megaphone } from 'lucide-react';

export interface WidgetDefinition {
  id: string;
  title: string;
  icon: LucideIcon;
  minWidth?: number;
  minHeight?: number;
  defaultWidth?: number;
  defaultHeight?: number;
}

export const WIDGET_DEFINITIONS: WidgetDefinition[] = [
  {
    id: 'quick-stats',
    title: 'Quick Stats',
    icon: BarChart3,
    minWidth: 2,
    minHeight: 2,
    defaultWidth: 2,
    defaultHeight: 2,
  },
  {
    id: 'recent-classes',
    title: 'Recent Classes',
    icon: Calendar,
    minWidth: 3,
    minHeight: 2,
    defaultWidth: 3,
    defaultHeight: 2,
  },
  {
    id: 'student-progress',
    title: 'Student Progress',
    icon: Users,
    minWidth: 2,
    minHeight: 2,
    defaultWidth: 2,
    defaultHeight: 2,
  },
  {
    id: 'revenue-chart',
    title: 'Revenue Chart',
    icon: DollarSign,
    minWidth: 4,
    minHeight: 3,
    defaultWidth: 4,
    defaultHeight: 3,
  },
  {
    id: 'attendance',
    title: 'Attendance',
    icon: Clock,
    minWidth: 2,
    minHeight: 2,
    defaultWidth: 2,
    defaultHeight: 2,
  },
  {
    id: 'announcements',
    title: 'Announcements',
    icon: Megaphone,
    minWidth: 3,
    minHeight: 2,
    defaultWidth: 3,
    defaultHeight: 2,
  },
];
