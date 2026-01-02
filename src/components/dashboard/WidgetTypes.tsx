import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { QuickActions } from './QuickActions';
import { StatCard } from './StatCard';
import { ParentSignupLinkWidget } from './ParentSignupLinkWidget';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Copy, Settings } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { useClassCapacity } from '@/hooks/useClassCapacity';
import { useEnrollmentTrends } from '@/hooks/useEnrollmentTrends';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';

export interface WidgetDefinition {
  id: string;
  name: string;
  description: string;
  component: React.ComponentType;
  category: 'stats' | 'actions' | 'charts' | 'info';
  defaultSize: {
    w: number;
    h: number;
  };
}

// Staff Invitation Code Widget Component
const StaffInvitationCodeWidget = () => {
  const { profile } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [gym, setGym] = React.useState<{ id: string; staff_invitation_code: string | null; name: string } | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const fetchGym = async () => {
      if (!profile?.gym_id) return;
      
      try {
        // Use gym_id directly from profile
        const gymId = profile.gym_id;
        
        // Check cache first
        const { getCache, setCache, withTimeout } = await import('@/utils/queryHelpers');
        const cached = getCache(`staff_invitation_${gymId}`);
        if (cached) {
          setGym(cached);
          setLoading(false);
          return;
        }

        // Fetch gym data including staff_invitation_code with timeout
        const query = supabase
          .from('gyms')
          .select('id, signup_code, name')
          .eq('id', gymId)
          .maybeSingle();

        const result = await withTimeout(query, 8000) as any;
        const { data: gymData, error: gymError } = result;

        if (gymError) {
          console.error('Error fetching gym:', gymError);
        } else {
          const gymInfo = {
            id: gymData.id,
            staff_invitation_code: gymData.signup_code,
            name: gymData.name
          };
          setGym(gymInfo);
          setCache(`staff_invitation_${gymId}`, gymInfo);
        }
      } catch (error) {
        console.error('Error in fetchGym:', error);
        // Try cached data as fallback
        const { getCache } = await import('@/utils/queryHelpers');
        const cached = getCache(`staff_invitation_${profile.gym_id}`);
        if (cached) {
          setGym(cached);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchGym();
  }, [profile?.gym_id]);

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: 'Copied!',
        description: 'Staff invitation code copied to clipboard',
      });
    } catch (error) {
      console.error('Failed to copy:', error);
      toast({
        title: 'Copy failed',
        description: 'Could not copy to clipboard',
        variant: 'destructive',
      });
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Staff Invitation Code</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Loading...</p>
        </CardContent>
      </Card>
    );
  }

  if (!gym?.staff_invitation_code) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Staff Invitation Code</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground">
            No staff invitation code is set for your gym.
          </p>
          <Button 
            variant="outline" 
            onClick={() => navigate('/settings')}
            className="w-full"
          >
            <Settings className="h-4 w-4 mr-2" />
            Update Gym Settings
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Staff Invitation Code</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">
            Share this code with staff members to allow them to join:
          </p>
          <div className="p-3 bg-muted rounded-md text-lg font-mono text-center tracking-wider">
            {gym.staff_invitation_code}
          </div>
        </div>
        
        <Button 
          variant="outline" 
          onClick={() => copyToClipboard(gym.staff_invitation_code!)}
          className="w-full"
        >
          <Copy className="h-4 w-4 mr-2" />
          Copy Code
        </Button>
      </CardContent>
    </Card>
  );
};

// Total Students Widget - Optimized to prevent excessive re-renders
const TotalStudentsWidget = React.memo(() => {
  const { toast } = useToast();
  const { profile } = useAuth();
  
  // Get gym_id from auth profile instead of outlet context
  const gymId = profile?.gym_id;

  const { data: studentData, isLoading, error } = useQuery({
    queryKey: ['totalStudentsWithTrend', gymId],
    queryFn: async () => {
      if (!gymId) {
        console.error('TotalStudentsWidget: No gym ID available');
        throw new Error('No gym ID available');
      }
      
      const { getTotalStudentsWithTrend } = await import('@/utils/studentUtils');
      return getTotalStudentsWithTrend(gymId);
    },
    enabled: !!gymId,
    retry: 1,
    staleTime: 1000 * 60 * 60, // Cache for 1 hour
    refetchOnMount: false, // Prevent refetch on mount
    refetchOnWindowFocus: false, // Prevent refetch on window focus
  });

  React.useEffect(() => {
    if (error) {
      toast({
        title: 'Error',
        description: 'Failed to load student data. Please try again.',
        variant: 'destructive',
      });
    }
  }, [error, toast]);

  // Show loading state while gymId is not available
  if (!gymId) {
    return (
      <StatCard
        title="Total Students"
        value="Loading..."
        icon="👥"
      />
    );
  }

  if (isLoading) {
    return (
      <StatCard
        title="Total Students"
        value="Loading..."
        icon="👥"
      />
    );
  }

  if (error || !studentData) {
    console.error('TotalStudentsWidget error:', error);
    return (
      <StatCard
        title="Total Students"
        value="Error"
        trend={{ value: "Unable to load", isPositive: false }}
        icon="👥"
      />
    );
  }

  return (
    <StatCard
      title="Total Students"
      value={studentData.value.toString()}
      trend={studentData.trend}
      icon="👥"
    />
  );
});

// Classes This Week Widget
const ClassesThisWeekWidget = () => {
  const { profile } = useAuth();
  const { toast } = useToast();
  const gymId = profile?.gym_id;

  const { data: classData, isLoading, error } = useQuery({
    queryKey: ['classesThisWeekWithTrendV2', gymId],
    queryFn: async () => {
      if (!gymId) throw new Error('No gym ID available');
      
      const { getClassesThisWeekWithTrend } = await import('@/utils/classUtils');
      return getClassesThisWeekWithTrend(gymId);
    },
    enabled: !!gymId,
    retry: 1,
    staleTime: 1000 * 60 * 60, // Cache for 1 hour
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });

  React.useEffect(() => {
    if (error) {
      toast({
        title: 'Error',
        description: 'Failed to load classes this week data. Please try again.',
        variant: 'destructive',
      });
    }
  }, [error, toast]);

  if (isLoading) {
    return (
      <StatCard
        title="Classes This Week"
        value="Loading..."
        icon="📅"
      />
    );
  }

  if (error || !classData) {
    return (
      <StatCard
        title="Classes This Week"
        value="Error"
        trend={{ value: "Unable to load", isPositive: false }}
        icon="📅"
      />
    );
  }

  return (
    <StatCard
      title="Classes This Week"
      value={classData.value.toString()}
      trend={classData.trend}
      icon="📅"
    />
  );
};

// Monthly Revenue Widget
const MonthlyRevenueWidget = () => {
  const { toast } = useToast();
  const { profile } = useAuth();
  const gymId = profile?.gym_id;

  const { data, isLoading, error } = useQuery({
    queryKey: ['monthlyRevenue', gymId],
    queryFn: async () => {
      if (!gymId) throw new Error('No gym ID available');
      
      const { getMonthlyRevenueWithTrend } = await import('@/utils/revenueUtils');
      return getMonthlyRevenueWithTrend(supabase, gymId);
    },
    enabled: !!gymId,
    retry: 1,
    staleTime: 1000 * 60 * 60, // Cache for 1 hour
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });

  React.useEffect(() => {
    if (error) {
      toast({
        title: 'Error',
        description: 'Failed to load monthly revenue data. Please try again.',
        variant: 'destructive',
      });
    }
  }, [error, toast]);

  if (isLoading) {
    return (
      <StatCard
        title="Monthly Revenue"
        value="Loading..."
        icon="💰"
      />
    );
  }

  if (error || !data) {
    return (
      <StatCard
        title="Monthly Revenue"
        value="Error"
        trend={{ value: "Unable to load", isPositive: false }}
        icon="💰"
      />
    );
  }

  return (
    <StatCard
      title="Monthly Revenue"
      value={`$${data.value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
      trend={data.trend}
      icon="💰"
    />
  );
};

// New Enrollments Widget
const NewEnrollmentsWidget = () => {
  const { profile } = useAuth();
  const { toast } = useToast();
  const gymId = profile?.gym_id;

  const { data, isLoading, error } = useQuery({
    queryKey: ['newEnrollments', gymId],
    queryFn: async () => {
      if (!gymId) throw new Error('No gym ID available');
      
      const { getNewEnrollmentsWithTrend } = await import('@/utils/enrollmentUtils');
      return getNewEnrollmentsWithTrend(gymId);
    },
    enabled: !!gymId,
    retry: 1,
    staleTime: 1000 * 60 * 60, // Cache for 1 hour
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });

  if (error) {
    toast({
      title: 'Error',
      description: 'Failed to load new enrollments data. Please try again.',
      variant: 'destructive',
    });
    return <StatCard title="New Enrollments" value="Error" icon="🎯" />;
  }

  if (isLoading) {
    return <StatCard title="New Enrollments" value="Loading..." icon="🎯" />;
  }

  if (!data) {
    return <StatCard title="New Enrollments" value="0" icon="🎯" />;
  }

  return (
    <StatCard
      title="New Enrollments"
      value={data.value.toString()}
      trend={data.trend}
      icon="🎯"
    />
  );
};

// Class Distribution Chart Widget
const ClassDistributionWidget = () => {
  const { profile } = useAuth();
  const [data, setData] = React.useState([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const fetchClassDistribution = async () => {
      if (!profile?.gym_id) return;
      
      try {
        const gymId = profile.gym_id;
        
        // Import cache utilities
        const { getCache, setCache, withTimeout } = await import('@/utils/queryHelpers');
        
        // Check cache first
        const cached = getCache(`class_type_distribution_${gymId}`);
        if (cached) {
          setData(cached);
          setLoading(false);
          return;
        }

        // Fetch class types for this gym
        const classTypesQuery = supabase
          .from('class_types')
          .select('id, name')
          .eq('gym_id', gymId);

        const classTypesResult = await withTimeout(classTypesQuery, 10000) as any;
        const { data: classTypesData, error: classTypesError } = classTypesResult;

        // Fetch all classes for this gym
        const classesQuery = supabase
          .from('classes')
          .select('id, class_type_id')
          .eq('gym_id', gymId);

        const classesResult = await withTimeout(classesQuery, 10000) as any;
        const { data: classesData, error: classesError } = classesResult;

        if (classTypesError || classesError) {
          console.error('Error fetching class distribution:', classTypesError || classesError);
          const fallback = getCache(`class_type_distribution_${gymId}`);
          if (fallback) {
            setData(fallback);
          }
        } else if (classTypesData && classesData) {
          // Count classes by class type
          const classCountsByType: Record<string, number> = {};
          classTypesData.forEach((type: any) => {
            classCountsByType[type.id] = 0;
          });

          classesData.forEach((cls: any) => {
            if (cls.class_type_id && classCountsByType.hasOwnProperty(cls.class_type_id)) {
              classCountsByType[cls.class_type_id]++;
            }
          });

          // Create chart data with class type names and counts
          const chartData = classTypesData
            .map((type: any) => ({
              name: type.name,
              value: classCountsByType[type.id] || 0
            }))
            .filter((item: any) => item.value > 0);

          setData(chartData);
          setCache(`class_type_distribution_${gymId}`, chartData);
        }
      } catch (error) {
        console.error('Error in fetchClassDistribution:', error);
        const { getCache } = await import('@/utils/queryHelpers');
        const cached = getCache(`class_type_distribution_${profile.gym_id}`);
        if (cached) {
          setData(cached);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchClassDistribution();
  }, [profile?.gym_id]);

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Class Distribution</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <p>Loading...</p>
        ) : data.length === 0 ? (
          <p className="text-muted-foreground">No data available yet</p>
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                labelLine={false}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
};

// Top Classes Widget - now with real enrollment data
const TopClassesWidget = () => {
  const { profile } = useAuth();
  const [data, setData] = React.useState([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const fetchTopClasses = async () => {
      if (!profile?.gym_id) return;
      
      try {
        const gymId = profile.gym_id;
        
        // Import cache utilities
        const { getCache, setCache, withTimeout } = await import('@/utils/queryHelpers');
        
        // Check cache first
        const cached = getCache(`top_classes_${gymId}`);
        if (cached) {
          setData(cached);
          setLoading(false);
          return;
        }

        // First, get enrollment counts by class with timeout
        const enrollmentQuery = supabase
          .from('enrollments')
          .select('class_id')
          .eq('gym_id', gymId);

        const resultEnroll = await withTimeout(enrollmentQuery, 12000) as any;
        const { data: enrollmentCounts, error: enrollmentError } = resultEnroll;

        if (enrollmentError) {
          console.error('Error fetching enrollments:', enrollmentError);
          // Try cached fallback
          const fallback = getCache(`top_classes_${gymId}`);
          if (fallback) {
            setData(fallback);
          } else {
            setData([]);
          }
          return;
        }

        // Count enrollments per class
        const classEnrollmentMap = enrollmentCounts.reduce((acc, enrollment) => {
          acc[enrollment.class_id] = (acc[enrollment.class_id] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);

        // Get unique class IDs that have enrollments
        const classIds = Object.keys(classEnrollmentMap);

        if (classIds.length === 0) {
          const emptyData = [];
          setData(emptyData);
          setCache(`top_classes_${gymId}`, emptyData);
          return;
        }

        // Fetch class details for those classes with timeout
        const classQuery = supabase
          .from('classes')
          .select('id, name')
          .in('id', classIds)
          .eq('gym_id', gymId);

        const resultClasses = await withTimeout(classQuery, 12000) as any;
        const { data: classData, error: classError } = resultClasses;

        if (classError) {
          console.error('Error fetching classes:', classError);
          // Try cached fallback
          const fallback = getCache(`top_classes_${gymId}`);
          if (fallback) {
            setData(fallback);
          } else {
            setData([]);
          }
          return;
        }

        // Combine class data with enrollment counts and sort by enrollment count
        const chartData = classData
          .map((cls) => ({
            name: cls.name,
            enrollments: classEnrollmentMap[cls.id] || 0,
          }))
          .sort((a, b) => b.enrollments - a.enrollments)
          .slice(0, 5); // Top 5 classes

        setData(chartData);
        setCache(`top_classes_${gymId}`, chartData);
      } catch (error) {
        console.error('Error in fetchTopClasses:', error);
        // Try cached data as final fallback
        const { getCache } = await import('@/utils/queryHelpers');
        const cached = getCache(`top_classes_${profile.gym_id}`);
        if (cached) {
          setData(cached);
        } else {
          setData([]);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchTopClasses();
  }, [profile?.gym_id]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Top Classes</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <p>Loading...</p>
        ) : data.length === 0 ? (
          <p className="text-muted-foreground">No data available yet</p>
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="enrollments" fill="#8884d8" />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
};

// Enrollment Trends Widget
const EnrollmentTrendsWidget = () => {
  const { profile } = useAuth();
  const [gymId, setGymId] = React.useState<string | undefined>(undefined);
  
  React.useEffect(() => {
    if (profile?.gym_id) {
      setGymId(profile.gym_id);
    }
  }, [profile?.gym_id]);

  const { data, loading } = useEnrollmentTrends(gymId);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Enrollment Trends</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <p>Loading...</p>
        ) : !data || data.length === 0 ? (
          <p className="text-muted-foreground">No enrollment data available yet</p>
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="newStudents" stroke="#8884d8" strokeWidth={2} />
              <Line type="monotone" dataKey="renewals" stroke="#82ca9d" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
};

// Class Capacity Widget
const ClassCapacityWidget = () => {
  const { profile } = useAuth();
  const [gymId, setGymId] = React.useState<string | undefined>(undefined);
  const [currentDate] = React.useState(new Date());
  
  React.useEffect(() => {
    if (profile?.gym_id) {
      setGymId(profile.gym_id);
    }
  }, [profile?.gym_id]);

  const { capacity, loading } = useClassCapacity(gymId, currentDate);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Class Capacity Overview</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <p>Loading...</p>
        ) : (
          <div className="space-y-2">
            <div className="text-2xl font-bold">
              {capacity !== null ? `${capacity.toFixed(1)}%` : 'N/A'}
            </div>
            <p className="text-sm text-muted-foreground">
              Average class capacity utilization
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export const availableWidgets: WidgetDefinition[] = [
  {
    id: 'total_students',
    name: 'Total Students',
    description: 'Display the total number of students in your gym',
    component: TotalStudentsWidget,
    category: 'stats',
    defaultSize: { w: 3, h: 2 }
  },
  {
    id: 'classes_this_week',
    name: 'Classes This Week',
    description: 'Show the number of classes scheduled for this week',
    component: ClassesThisWeekWidget,
    category: 'stats',
    defaultSize: { w: 3, h: 2 }
  },
  {
    id: 'monthly_revenue',
    name: 'Monthly Revenue',
    description: 'Display monthly revenue statistics',
    component: MonthlyRevenueWidget,
    category: 'stats',
    defaultSize: { w: 3, h: 2 }
  },
  {
    id: 'new_enrollments',
    name: 'New Enrollments',
    description: 'Show recent enrollment statistics',
    component: NewEnrollmentsWidget,
    category: 'stats',
    defaultSize: { w: 3, h: 2 }
  },
  {
    id: 'quick_actions',
    name: 'Quick Actions',
    description: 'Quick access buttons for common tasks',
    component: QuickActions,
    category: 'actions',
    defaultSize: { w: 6, h: 3 }
  },
  {
    id: 'staff_invitation_code',
    name: 'Staff Invitation Code',
    description: 'Display and manage staff invitation codes',
    component: StaffInvitationCodeWidget,
    category: 'info',
    defaultSize: { w: 6, h: 2 }
  },
  {
    id: 'parent_signup_link',
    name: 'Parent Signup Link',
    description: 'Share parent signup link with QR code',
    component: ParentSignupLinkWidget,
    category: 'info',
    defaultSize: { w: 12, h: 5 }
  },
  {
    id: 'class_distribution',
    name: 'Class Distribution',
    description: 'Pie chart showing class distribution',
    component: ClassDistributionWidget,
    category: 'charts',
    defaultSize: { w: 4, h: 4 }
  },
  {
    id: 'top_classes',
    name: 'Top Classes',
    description: 'Bar chart of most popular classes',
    component: TopClassesWidget,
    category: 'charts',
    defaultSize: { w: 4, h: 4 }
  },
  {
    id: 'enrollment_trends',
    name: 'Enrollment Trends',
    description: 'Line chart showing enrollment trends over time',
    component: EnrollmentTrendsWidget,
    category: 'charts',
    defaultSize: { w: 4, h: 4 }
  },
  {
    id: 'class_capacity',
    name: 'Class Capacity',
    description: 'Horizontal bar chart showing class capacity utilization',
    component: ClassCapacityWidget,
    category: 'charts',
    defaultSize: { w: 12, h: 2 }
  },
  {
    id: 'expiring_subscriptions',
    name: 'Expiring Subscriptions',
    description: 'List of subscriptions expiring within 14 days',
    component: React.lazy(() => import('./ExpiringSubscriptionsWidget').then(m => ({ default: m.ExpiringSubscriptionsWidget }))),
    category: 'info',
    defaultSize: { w: 4, h: 4 }
  }
];
