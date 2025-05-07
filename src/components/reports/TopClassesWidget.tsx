
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Users } from 'lucide-react';

interface TopClass {
  class_id: string;
  class_name: string;
  instructor: string;
  enrollment_count: number;
  max_students: number;
}

interface TopClassesWidgetProps {
  gymId: string | undefined;
}

const TopClassesWidget = ({ gymId }: TopClassesWidgetProps) => {
  const [topClasses, setTopClasses] = useState<TopClass[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTopClasses = async () => {
      if (!gymId) return;
      setLoading(true);
      try {
        // Step 1: Fetch classes for the given gym_id with instructor info
        const { data: classesData, error: classesError } = await supabase
          .from('classes')
          .select('id, name, instructor, max_students')
          .eq('gym_id', gymId);

        if (classesError) throw classesError;

        if (!classesData || classesData.length === 0) {
          setTopClasses([]);
          setLoading(false);
          return;
        }

        // Get the class IDs
        const classIds = classesData.map(cls => cls.id);

        // Step 2: Fetch enrollments for these class IDs
        const { data: enrollmentsData, error: enrollmentsError } = await supabase
          .from('enrollments')
          .select('class_id')
          .in('class_id', classIds);

        if (enrollmentsError) throw enrollmentsError;

        // Step 3: Aggregate enrollments by class
        const classCounts: Record<string, number> = {};
        enrollmentsData.forEach(enrollment => {
          const classId = enrollment.class_id;
          classCounts[classId] = (classCounts[classId] || 0) + 1;
        });

        // Step 4: Create the final data structure with all required info
        const classesWithDetails = classesData.map(cls => ({
          class_id: cls.id,
          class_name: cls.name,
          instructor: cls.instructor,
          enrollment_count: classCounts[cls.id] || 0,
          max_students: cls.max_students
        }));

        // Step 5: Sort by enrollment count and take top 5
        const sortedClasses = classesWithDetails
          .sort((a, b) => b.enrollment_count - a.enrollment_count)
          .slice(0, 5);

        setTopClasses(sortedClasses);
      } catch (error: any) {
        console.error('Error fetching top classes:', error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchTopClasses();
  }, [gymId]);

  // Function to determine class status and get appropriate badge
  const getStatusBadge = (enrollmentCount: number, maxStudents: number) => {
    const ratio = enrollmentCount / maxStudents;
    
    if (ratio >= 1) {
      return <Badge variant="destructive">Full</Badge>;
    } else if (ratio >= 0.8) {
      return <Badge variant="secondary" className="bg-gray-200 text-gray-800">Almost Full</Badge>;
    } else {
      return <Badge variant="default" className="bg-indigo-500">Available</Badge>;
    }
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-xl font-bold">Top Classes</CardTitle>
            <CardDescription className="text-muted-foreground mt-1">
              Classes with highest enrollment
            </CardDescription>
          </div>
          <Users className="h-5 w-5 text-muted-foreground" />
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : topClasses.length === 0 ? (
          <p className="text-muted-foreground text-center py-4">No classes with enrollments found.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-b border-gray-100">
                <TableHead className="text-gray-500 font-normal">Class</TableHead>
                <TableHead className="text-gray-500 font-normal">Status</TableHead>
                <TableHead className="text-gray-500 font-normal">Instructor</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {topClasses.map((topClass) => (
                <TableRow key={topClass.class_id} className="border-b border-gray-100">
                  <TableCell className="font-medium py-4">
                    {topClass.class_name}
                  </TableCell>
                  <TableCell className="py-4">
                    {getStatusBadge(topClass.enrollment_count, topClass.max_students)}
                  </TableCell>
                  <TableCell className="py-4">
                    {topClass.instructor}
                  </TableCell>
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
