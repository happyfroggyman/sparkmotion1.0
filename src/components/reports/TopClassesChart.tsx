
import { useState, useEffect } from 'react';
import { Bar } from 'react-chartjs-2';
import { 
  Chart as ChartJS, 
  CategoryScale, 
  LinearScale, 
  BarElement, 
  Title, 
  Tooltip, 
  Legend 
} from 'chart.js';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users } from 'lucide-react';

// Register Chart.js components
ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

interface TopClass {
  class_id: string;
  class_name: string;
  enrollment_count: number;
}

interface TopClassesChartProps {
  gymId: string;
}

const TopClassesChart = ({ gymId }: TopClassesChartProps) => {
  const [topClasses, setTopClasses] = useState<TopClass[]>([]);
  const [loading, setLoading] = useState(true);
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
          .map((item: any) => ({
            class_id: item.class_id,
            class_name: item.class_name,
            enrollment_count: item.count,
          }))
          .sort((a, b) => b.enrollment_count - a.enrollment_count)
          .slice(0, 5); // Top 5 classes

        console.log('Sorted top classes for chart:', sortedClasses);
        setTopClasses(sortedClasses);
      } catch (error: any) {
        console.error('Error fetching top classes for chart:', error.message);
        toast({ 
          title: "Error", 
          description: "Failed to load top classes chart.", 
          variant: "destructive" 
        });
      } finally {
        setLoading(false);
      }
    };

    fetchTopClasses();
  }, [gymId, toast]);

  // Prepare chart data
  const chartData = {
    labels: topClasses.map((cls) => cls.class_name),
    datasets: [
      {
        label: 'Enrollments',
        data: topClasses.map((cls) => cls.enrollment_count),
        backgroundColor: 'rgba(75, 192, 192, 0.6)',
        borderColor: 'rgba(75, 192, 192, 1)',
        borderWidth: 1,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
      },
      title: {
        display: false,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        title: {
          display: true,
          text: 'Number of Enrollments',
        },
      },
      x: {
        title: {
          display: true,
          text: 'Classes',
        },
      },
    },
  };

  if (loading) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div>
            <CardTitle>Top Classes</CardTitle>
            <p className="text-sm text-muted-foreground">Classes with highest enrollment</p>
          </div>
          <Users className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin h-6 w-6 border-4 border-primary border-t-transparent rounded-full"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle>Top Classes</CardTitle>
          <p className="text-sm text-muted-foreground">Classes with highest enrollment</p>
        </div>
        <Users className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {topClasses.length === 0 ? (
          <p className="text-muted-foreground text-center py-12">No classes with enrollments found.</p>
        ) : (
          <div className="h-64">
            <Bar data={chartData} options={chartOptions} />
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default TopClassesChart;
