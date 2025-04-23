
import React, { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ClassScheduler } from '@/components/classes/ClassScheduler';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function ClassScheduling() {
  const [refreshKey, setRefreshKey] = useState(0);
  
  const handleClassAdded = () => {
    // Increment the refresh key to trigger a refresh of any components
    // that depend on this key (useful for refreshing lists after adding an item)
    setRefreshKey(prevKey => prevKey + 1);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Class Scheduling</h1>
        <p className="text-muted-foreground">Create and manage your class schedule.</p>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ClassScheduler onClassAdded={handleClassAdded} />
          
          <Card>
            <CardHeader>
              <CardTitle>Upcoming Classes</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-4">
                Classes that have been scheduled will appear here.
              </p>
              {/* If we had a class list component, it would go here */}
              {/* We could use refreshKey as a dependency to trigger refreshes */}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
