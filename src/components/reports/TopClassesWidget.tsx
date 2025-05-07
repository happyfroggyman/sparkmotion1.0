
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';

interface TopClass {
  class_id: string;
  class_name: string;
  enrollment_count: number;
}

interface TopClassesWidgetProps {
  gymId: string | null;
}

const TopClassesWidget: React.FC<TopClassesWidgetProps> = ({ gymId }) => {
  const [topClasses, setTopClasses] = useState<TopClass[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const fetchTopClasses = async () => {
      if (!gymId) return;
      setLoading(true);
      try {
        // Step 1: Fetch classes for the given gym_id
        const { data: classesData, error: classesError } = await supabase
          .from('classes')
          .select('id, name')
          .eq('gym_id', gymId);

        if (classesError) throw classesError;
        console.log('Fetched classes for gym_id:', gymId, classesData);

        if (!classesData || classesData.length === 0) {
          console.log('No classes found for gym_id:', gymId);
          setTopClasses([]);
          setLoading(false);
          return;
        }

        // Get the class IDs
        const classIds = classesData.map((cls: any) => cls.id);
        console.log('Class IDs:', classIds);

        // Step 2: Fetch enrollments for these class IDs
        const { data: enrollmentsData, error: enrollmentsError } = await supabase
          .from('enrollments')
          .select('class_id')
          .in('class_id', classIds);

        if (enrollmentsError) throw enrollmentsError;
        console.log('Raw enrollments data:', enrollmentsData);

        // Step 3: Aggregate enrollments by class
        const classCounts = enrollmentsData.reduce((acc: { [key: string]: { class_id: string; class_name: string; count: number } }, enrollment: any) => {
          const classId = enrollment.class_id;
          const classDetail = classesData.find((cls: any) => cls.id === classId);
          const className = classDetail?.name || 'Unknown Class';
          
          if (!acc[classId]) {
            acc[classId] = { class_id: classId, class_name: className, count: 0 };
          }
          acc[classId].count += 1;
          return acc;
        }, {});

        console.log('Aggregated class counts:', classCounts);

        // Step 4: Convert to array and sort by enrollment count
        const sortedClasses = Object.values(classCounts)
          .map((item) => ({
            class_id: item.class_id,
            class_name: item.class_name,
            enrollment_count: item.count,
          }))
          .sort((a, b) => b.enrollment_count - a.enrollment_count)
          .slice(0, 5); // Top 5 classes

        console.log('Sorted top classes:', sortedClasses);
        setTopClasses(sortedClasses);
      } catch (error: any) {
        console.error('Error fetching top classes:', error.message);
        toast({ 
          title: "Error", 
          description: "Failed to load top classes.", 
          variant: "destructive" 
        });
      } finally {
        setLoading(false);
      }
    };

    fetchTopClasses();
  }, [gymId, toast]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Top Classes</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-full" />
          </div>
        ) : topClasses.length === 0 ? (
          <p className="text-muted-foreground text-center py-4">No classes with enrollments found.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Class Name</TableHead>
                <TableHead className="text-right">Enrollments</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {topClasses.map((topClass) => (
                <TableRow key={topClass.class_id}>
                  <TableCell
                    className="cursor-pointer text-primary hover:underline font-medium"
                    onClick={() => navigate(`/classes/${topClass.class_id}`)}
                  >
                    {topClass.class_name}
                  </TableCell>
                  <TableCell className="text-right">{topClass.enrollment_count}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};

export default TopClassesWidget;
