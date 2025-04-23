
import React from 'react';
import { InventoryTracker } from '@/components/inventory/InventoryTracker';

export default function Inventory() {
  return (
    <div className="space-y-6 max-w-6xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Inventory Management</h1>
      <InventoryTracker />
    </div>
  );
}
