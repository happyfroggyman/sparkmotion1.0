
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { supabase } from '@/integrations/supabase/client';
import { 
  Card, 
  CardHeader, 
  CardTitle, 
  CardDescription, 
  CardContent 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChevronRight } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface ClassItem {
  id: string;
  name: string;
  date: string;
  start_time: string;
  end_time: string;
  instructor: string;
  class_types?: {
    name: string;
  };
}

const Classes = () => {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const fetchClasses = async () => {
      try {
        const { data, error } = await supabase
          .from('classes')
          .select('id, name, date, start_time, end_time, instructor, class_types(name)')
          .order('date', { ascending: true });

        if (error) {
          throw error;
        }

        setClasses(data || []);
      } catch (error: any) {
        console.error('Error fetching classes:', error.message);
        toast({
          title: "Error",
          description: "Failed to load classes. Please try again.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchClasses();
  }, [toast]);

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch (e) {
      return dateString;
    }
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 mt-2">
        <div>
          <h1 className="text-3xl font-bold">Classes</h1>
          <p className="text-muted-foreground">View and manage all scheduled classes</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Scheduled Classes</CardTitle>
          <CardDescription>Click on a class to view enrolled students</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
            </div>
          ) : classes.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>No classes found. Schedule a class to get started.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {classes.map((cls) => (
                <Link 
                  to={`/classes/${cls.id}/students`} 
                  key={cls.id}
                  className="block no-underline"
                >
                  <div className="border rounded-lg p-4 hover:bg-muted transition-colors flex justify-between items-center group">
                    <div>
                      <h3 className="text-lg font-medium">{cls.name}</h3>
                      <p className="text-muted-foreground">{formatDate(cls.date)}</p>
                      <p className="text-muted-foreground">{cls.start_time} - {cls.end_time}</p>
                      <p className="text-sm">Type: {cls.class_types?.name || 'N/A'}</p>
                      <p className="text-sm">Instructor: {cls.instructor}</p>
                    </div>
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="sm">
                        <span className="mr-2">View Students</span>
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </DashboardLayout>
  );
};

export default Classes;
