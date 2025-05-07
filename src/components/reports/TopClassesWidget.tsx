
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { User } from 'lucide-react';

interface ClassWithEnrollment {
  id: string;
  name: string;
  instructor: string;
  status: 'Available' | 'Almost Full' | 'Full';
  enrollment_count: number;
  capacity?: number;
}

interface TopClassesWidgetProps {
  gymId: string | null;
}

const TopClassesWidget: React.FC<TopClassesWidgetProps> = ({ gymId }) => {
  const [topClasses, setTopClasses] = useState<ClassWithEnrollment[]>([]);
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
          .select('id, name, instructor, capacity')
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

        // Step 3: Calculate enrollment counts and status for each class
        const classesWithEnrollment = classesData.map((classItem: any) => {
          const enrollments = enrollmentsData.filter((e: any) => e.class_id === classItem.id);
          const enrollmentCount = enrollments.length;
          const capacity = classItem.capacity || 20; // Default capacity if not set
          
          let status: 'Available' | 'Almost Full' | 'Full' = 'Available';
          
          // Calculate fill percentage
          const fillPercent = (enrollmentCount / capacity) * 100;
          
          if (fillPercent >= 100) {
            status = 'Full';
          } else if (fillPercent >= 75) {
            status = 'Almost Full';
          }
          
          return {
            id: classItem.id,
            name: classItem.name,
            instructor: classItem.instructor || 'Not assigned',
            status,
            enrollment_count: enrollmentCount,
            capacity
          };
        });

        // Sort by enrollment count
        const sortedClasses = classesWithEnrollment
          .sort((a, b) => b.enrollment_count - a.enrollment_count)
          .slice(0, 5); // Top 5 classes

        console.log('Top classes with enrollment data:', sortedClasses);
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
    <Card className="overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>Top Classes</CardTitle>
            <p className="text-sm text-muted-foreground">Classes with highest enrollment</p>
          </div>
          <User className="h-5 w-5 text-muted-foreground" />
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {loading ? (
          <div className="p-6 space-y-2">
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-full" />
          </div>
        ) : topClasses.length === 0 ? (
          <p className="text-muted-foreground text-center p-6">No classes with enrollments found.</p>
        ) : (
          <div className="divide-y">
            <div className="grid grid-cols-3 px-6 py-3 text-sm text-muted-foreground font-medium">
              <div>Class</div>
              <div>Status</div>
              <div>Instructor</div>
            </div>
            
            {topClasses.map((classItem) => (
              <div 
                key={classItem.id} 
                className="grid grid-cols-3 px-6 py-4 hover:bg-muted/50 cursor-pointer"
                onClick={() => navigate(`/classes/${classItem.id}`)}
              >
                <div className="font-medium">{classItem.name}</div>
                <div>
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                    classItem.status === 'Full' 
                      ? 'bg-red-100 text-red-800' 
                      : classItem.status === 'Almost Full'
                        ? 'bg-gray-100 text-gray-800'
                        : 'bg-indigo-100 text-indigo-800'
                  }`}>
                    {classItem.status}
                  </span>
                </div>
                <div>{classItem.instructor}</div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default TopClassesWidget;
