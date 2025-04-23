
import React from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { SettingsTabs } from '@/components/settings/SettingsTabs';

export default function Settings() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Settings</h1>
          <p className="text-muted-foreground">Manage your account and application preferences.</p>
        </div>
        
        <div className="border rounded-md">
          <SettingsTabs />
        </div>
      </div>
    </DashboardLayout>
  );
}
