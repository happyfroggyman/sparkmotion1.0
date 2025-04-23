
import React from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';

export default function Dashboard() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Welcome to SparkMotion. This is a placeholder for the Dashboard page.</p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="p-6 bg-card text-card-foreground rounded-lg border shadow">
            <h2 className="text-xl font-semibold mb-2">Quick Stats</h2>
            <p>Student attendance and performance metrics will appear here.</p>
          </div>
          
          <div className="p-6 bg-card text-card-foreground rounded-lg border shadow">
            <h2 className="text-xl font-semibold mb-2">Upcoming Classes</h2>
            <p>Your upcoming classes schedule will be displayed here.</p>
          </div>
          
          <div className="p-6 bg-card text-card-foreground rounded-lg border shadow">
            <h2 className="text-xl font-semibold mb-2">Recent Activity</h2>
            <p>Latest actions and updates within your gym will appear here.</p>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
