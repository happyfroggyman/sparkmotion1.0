import React from 'react';
import { TotalStudentsWidget } from './TotalStudentsWidget';
import { QuickActionsWidget } from './QuickActionsWidget';
import { ParentSignupLinkWidget } from './ParentSignupLinkWidget';
import { StaffInvitationCodeWidget } from './StaffInvitationCodeWidget';
import { ClassDistributionWidget } from './ClassDistributionWidget';
import { TopClassesWidget } from './TopClassesWidget';
import { EnrollmentTrendsWidget } from './EnrollmentTrendsWidget';
import { ClassCapacityWidget } from './ClassCapacityWidget';

export interface WidgetDefinition {
  id: string;
  name: string;
  description: string;
  component: React.ComponentType;
}

export const widgetDefinitions: WidgetDefinition[] = [
  {
    id: 'total_students',
    name: 'Total Students',
    description: 'Display total number of students',
    component: TotalStudentsWidget
  },
  {
    id: 'quick_actions',
    name: 'Quick Actions',
    description: 'Quick access to common actions',
    component: QuickActionsWidget
  },
  {
    id: 'parent_signup_link',
    name: 'Parent Signup Link',
    description: 'Link for parent registration',
    component: ParentSignupLinkWidget
  },
  {
    id: 'staff_invitation_code',
    name: 'Staff Invitation Code',
    description: 'Code for staff invitations',
    component: StaffInvitationCodeWidget
  },
  {
    id: 'class_distribution',
    name: 'Class Distribution',
    description: 'Distribution of classes by type',
    component: ClassDistributionWidget
  },
  {
    id: 'top_classes',
    name: 'Top Classes',
    description: 'Most popular classes',
    component: TopClassesWidget
  },
  {
    id: 'enrollment_trends',
    name: 'Enrollment Trends',
    description: 'Student enrollment trends over time',
    component: EnrollmentTrendsWidget
  },
  {
    id: 'class_capacity',
    name: 'Class Capacity',
    description: 'Current class capacity utilization',
    component: ClassCapacityWidget
  }
];
