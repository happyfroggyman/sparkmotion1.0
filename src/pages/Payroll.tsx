
import React from 'react';
import { PayrollManagement } from '@/components/staff/PayrollManagement';

export default function Payroll() {
  return (
    <div className="space-y-6 max-w-6xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Payroll Management</h1>
      <PayrollManagement />
    </div>
  );
}
