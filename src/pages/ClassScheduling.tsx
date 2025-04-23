
import React from 'react';
import { ClassScheduler } from '@/components/classes/ClassScheduler';

export default function ClassScheduling() {
  const handleClassAdded = () => {
    // Refresh classes or update UI after a class is added
    console.log("Class added successfully");
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto p-6">
      <h1 className="text-2xl font-bold">Class Scheduling</h1>
      <ClassScheduler onClassAdded={handleClassAdded} />
    </div>
  );
}
