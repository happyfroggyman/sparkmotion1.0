
import React from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';

export default function Reports() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Reports</h1>
        <p className="text-muted-foreground">View analytics and generate reports for your gym.</p>
        
        <div className="bg-card text-card-foreground rounded-lg border shadow p-6">
          <div className="text-center py-12">
            <h2 className="text-xl font-semibold mb-2">Reports Dashboard</h2>
            <p className="text-muted-foreground mb-4">
              This is a placeholder for the Reports page. Analytics, visualizations, and downloadable reports will be available here.
            </p>
            <p className="text-sm text-muted-foreground">
              Track attendance trends, revenue metrics, and student progress over time.
            </p>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
