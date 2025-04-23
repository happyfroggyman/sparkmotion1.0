
import React from 'react';
import { StaffList } from '@/components/staff/StaffList';

export default function Staff() {
  return (
    <div className="space-y-6 max-w-6xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Staff Management</h1>
      <StaffList />
    </div>
  );
}
