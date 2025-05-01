
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { DashboardLayout } from '@/components/layout/DashboardLayout';

const ClassScheduling = () => {
  const [scheduledClasses, setScheduledClasses] = useState([]);

  useEffect(() => {
    const fetchScheduledClasses = async () => {
      const { data, error } = await supabase
        .from('classes')
        .select('id, name, date, class_types(name)')
        .gte('date', new Date().toISOString())
        .order('date', { ascending: true });

      if (error) {
        console.error('Error fetching scheduled classes:', error);
        return;
      }

      setScheduledClasses(data);
    };

    fetchScheduledClasses();
  }, []);

  return (
    <DashboardLayout>
      <div className="container py-6">
        <h1 className="text-3xl font-bold mb-6">Classes</h1>
        <Card>
          <CardHeader>
            <CardTitle>Scheduled Classes</CardTitle>
          </CardHeader>
          <CardContent>
            {scheduledClasses.length === 0 ? (
              <p>No scheduled classes found.</p>
            ) : (
              <ul className="space-y-4">
                {scheduledClasses.map((classItem) => (
                  <li key={classItem.id} className="border p-4 rounded-lg hover:bg-muted transition-colors cursor-pointer">
                    <Link to={`/classes/${classItem.id}/students`} className="block">
                      <h3 className="text-lg font-semibold">{classItem.name}</h3>
                      <p>Date: {new Date(classItem.date).toLocaleDateString()}</p>
                      <p>Type: {classItem.class_types?.name || 'Not specified'}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default ClassScheduling;
