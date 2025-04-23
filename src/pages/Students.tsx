
import React from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';

export default function Students() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Students</h1>
        <p className="text-muted-foreground">Manage your students and their information.</p>
        
        <div className="bg-card text-card-foreground rounded-lg border shadow p-6">
          <div className="text-center py-12">
            <h2 className="text-xl font-semibold mb-2">Student Management</h2>
            <p className="text-muted-foreground mb-4">
              This is a placeholder for the Students page. Functionality to add, view, and manage students will be implemented here.
            </p>
            <p className="text-sm text-muted-foreground">
              You'll be able to track enrollment, attendance, and progress for all students.
            </p>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
