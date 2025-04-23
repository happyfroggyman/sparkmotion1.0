
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, PlusCircle } from 'lucide-react';

interface Class {
  id: string;
  name: string;
  date: string;
  start_time: string;
  end_time: string;
  instructor: string;
  max_students: number;
  class_type_id?: string;
}

export default function Classes() {
  const { profile } = useAuth();
  const [classes, setClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.gym_id) {
      fetchClasses();
    }
  }, [profile?.gym_id]);

  const fetchClasses = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('classes')
      .select('*')
      .eq('gym_id', profile.gym_id)
      .order('date', { ascending: true });

    if (error) {
      setError("Failed to load classes.");
      console.error("Classes fetch error:", error);
    } else {
      setClasses(data || []);
    }
    setLoading(false);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Class Schedule</CardTitle>
          <Button size="sm" variant="outline">
            <PlusCircle className="mr-2 h-4 w-4" /> Add Class
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center items-center py-4">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : error ? (
            <p className="text-destructive text-center">{error}</p>
          ) : classes.length === 0 ? (
            <p className="text-center text-muted-foreground">
              No classes found. Click "Add Class" to create your first class.
            </p>
          ) : (
            <div className="space-y-4">
              {classes.map((classItem) => (
                <div 
                  key={classItem.id} 
                  className="border rounded-lg p-4 flex justify-between items-center"
                >
                  <div>
                    <h3 className="font-semibold">{classItem.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      {classItem.date} | {classItem.start_time} - {classItem.end_time}
                    </p>
                    <p className="text-sm">Instructor: {classItem.instructor}</p>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Capacity: {classItem.max_students}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
