import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Users, Calendar, DollarSign, UserPlus, Settings, Copy, Check } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';

export const TotalStudentsWidget = () => {
  const { profile } = useAuth();
  const { data: studentCount = 0 } = useQuery({
    queryKey: ['students', 'count', profile?.gym_id],
    queryFn: async () => {
      if (!profile?.gym_id) return 0;
      
      const { count, error } = await supabase
        .from('students')
        .select('*', { count: 'exact', head: true })
        .eq('gym_id', profile.gym_id);
      
      if (error) {
        console.error('Error fetching student count:', error);
        return 0;
      }
      
      return count || 0;
    },
    enabled: !!profile?.gym_id,
  });

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center">
          <Users className="h-4 w-4 text-muted-foreground" />
          <span className="ml-2 text-sm font-medium">Total Students</span>
        </div>
        <div className="mt-2">
          <div className="text-3xl font-bold">{studentCount}</div>
        </div>
      </CardContent>
    </Card>
  );
};

export const ClassesThisWeekWidget = () => {
  const { profile } = useAuth();
  const { data: classCount = 0 } = useQuery({
    queryKey: ['classes', 'week', profile?.gym_id],
    queryFn: async () => {
      if (!profile?.gym_id) return 0;
      
      const startOfWeek = new Date();
      startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(endOfWeek.getDate() + 6);
      
      const { count, error } = await supabase
        .from('classes')
        .select('*', { count: 'exact', head: true })
        .eq('gym_id', profile.gym_id)
        .gte('created_at', startOfWeek.toISOString())
        .lte('created_at', endOfWeek.toISOString());
      
      if (error) {
        console.error('Error fetching class count:', error);
        return 0;
      }
      
      return count || 0;
    },
    enabled: !!profile?.gym_id,
  });

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <span className="ml-2 text-sm font-medium">Classes This Week</span>
        </div>
        <div className="mt-2">
          <div className="text-3xl font-bold">{classCount}</div>
        </div>
      </CardContent>
    </Card>
  );
};

export const MonthlyRevenueWidget = () => {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center">
          <DollarSign className="h-4 w-4 text-muted-foreground" />
          <span className="ml-2 text-sm font-medium">Monthly Revenue</span>
        </div>
        <div className="mt-2">
          <div className="text-3xl font-bold">$12,847</div>
          <div className="text-xs text-muted-foreground">+12% from last month</div>
        </div>
      </CardContent>
    </Card>
  );
};

export const NewEnrollmentsWidget = () => {
  const { profile } = useAuth();
  const { data: enrollmentCount = 0 } = useQuery({
    queryKey: ['enrollments', 'month', profile?.gym_id],
    queryFn: async () => {
      if (!profile?.gym_id) return 0;
      
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);
      
      const { count, error } = await supabase
        .from('students')
        .select('*', { count: 'exact', head: true })
        .eq('gym_id', profile.gym_id)
        .gte('created_at', startOfMonth.toISOString());
      
      if (error) {
        console.error('Error fetching enrollment count:', error);
        return 0;
      }
      
      return count || 0;
    },
    enabled: !!profile?.gym_id,
  });

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center">
          <UserPlus className="h-4 w-4 text-muted-foreground" />
          <span className="ml-2 text-sm font-medium">New Enrollments</span>
        </div>
        <div className="mt-2">
          <div className="text-3xl font-bold">{enrollmentCount}</div>
          <div className="text-xs text-muted-foreground">This month</div>
        </div>
      </CardContent>
    </Card>
  );
};

export const QuickActionsWidget = () => (
  <Card>
    <CardHeader>
      <CardTitle className="text-lg">Quick Actions</CardTitle>
    </CardHeader>
    <CardContent className="space-y-2">
      <Button asChild className="w-full justify-start">
        <Link to="/students">
          <UserPlus className="mr-2 h-4 w-4" />
          Add New Student
        </Link>
      </Button>
      <Button asChild variant="outline" className="w-full justify-start">
        <Link to="/class-scheduling">
          <Calendar className="mr-2 h-4 w-4" />
          Schedule Class
        </Link>
      </Button>
      <Button asChild variant="outline" className="w-full justify-start">
        <Link to="/settings">
          <Settings className="mr-2 h-4 w-4" />
          Gym Settings
        </Link>
      </Button>
    </CardContent>
  </Card>
);

export const StaffInvitationCodeWidget = () => {
  const { profile, gymData } = useAuth();
  const [staffCode, setStaffCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  
  useEffect(() => {
    const fetchStaffCode = async () => {
      if (!profile?.gym_id) {
        setLoading(false);
        return;
      }
      
      try {
        const { data, error } = await supabase
          .from('gyms')
          .select('signup_code')
          .eq('id', profile.gym_id)
          .single();
          
        if (error) {
          console.error('Error fetching staff invitation code:', error);
        } else {
          setStaffCode(data?.signup_code || null);
        }
      } catch (error) {
        console.error('Error in fetchStaffCode:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchStaffCode();
  }, [profile?.gym_id]);
  
  const copyStaffCode = async () => {
    if (staffCode) {
      try {
        await navigator.clipboard.writeText(staffCode);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (error) {
        console.error('Failed to copy staff code:', error);
      }
    }
  };

  if (loading) {
    return (
      <Card className="mb-0 bg-muted/50 border-dashed">
        <CardContent className="pt-6">
          <div className="animate-pulse">
            <div className="h-4 bg-muted rounded w-1/2 mb-2"></div>
            <div className="h-3 bg-muted rounded w-3/4"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="mb-0 bg-muted/50 border-dashed">
      <CardContent className="pt-6">
        <div className="space-y-3">
          <div>
            <h3 className="font-semibold text-lg">Staff Invitation Code</h3>
            <p className="text-sm text-muted-foreground">
              Share this code with staff members to join your gym
            </p>
          </div>
          <div className="flex items-center gap-2">
            <code className="px-4 py-2 bg-background rounded-md font-mono text-lg">
              {staffCode || '------'}
            </code>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={copyStaffCode}
              disabled={!staffCode}
            >
              {copied ? (
                <>
                  <Check className="mr-1 h-3 w-3" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="mr-1 h-3 w-3" />
                  Copy
                </>
              )}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export const ParentSignupLinkWidget = () => {
  const { profile } = useAuth();
  const [parentCode, setParentCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  
  useEffect(() => {
    const fetchParentCode = async () => {
      if (!profile?.gym_id) {
        setLoading(false);
        return;
      }
      
      try {
        const { data, error } = await supabase
          .from('gyms')
          .select('parent_signup_code')
          .eq('id', profile.gym_id)
          .single();
          
        if (error) {
          console.error('Error fetching parent signup code:', error);
        } else {
          setParentCode(data?.parent_signup_code || null);
        }
      } catch (error) {
        console.error('Error in fetchParentCode:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchParentCode();
  }, [profile?.gym_id]);
  
  const copySignupLink = async () => {
    if (parentCode) {
      const signupLink = `${window.location.origin}/parent-signup?code=${parentCode}`;
      try {
        await navigator.clipboard.writeText(signupLink);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (error) {
        console.error('Failed to copy signup link:', error);
      }
    }
  };

  if (loading) {
    return (
      <Card className="mb-0">
        <CardContent className="pt-6">
          <div className="animate-pulse">
            <div className="h-4 bg-muted rounded w-1/2 mb-2"></div>
            <div className="h-3 bg-muted rounded w-3/4"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!parentCode) {
    return (
      <Card className="mb-0 border-orange-200 bg-orange-50">
        <CardContent className="pt-6">
          <div className="space-y-3">
            <div>
              <h3 className="font-semibold text-lg text-orange-800">Parent Signup Link</h3>
              <p className="text-sm text-orange-600">
                No parent signup code is set. Configure one in settings to enable parent registration.
              </p>
            </div>
            <Button asChild variant="outline" size="sm" className="border-orange-300 text-orange-700 hover:bg-orange-100">
              <Link to="/settings">
                <Settings className="mr-1 h-3 w-3" />
                Configure Settings
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const signupLink = `${window.location.origin}/parent-signup?code=${parentCode}`;

  return (
    <Card className="mb-0">
      <CardContent className="pt-6">
        <div className="space-y-3">
          <div>
            <h3 className="font-semibold text-lg">Parent Signup Link</h3>
            <p className="text-sm text-muted-foreground">
              Share this link with parents to register their children
            </p>
          </div>
          <div className="space-y-2">
            <div className="p-3 bg-muted rounded-md break-all text-sm font-mono">
              {signupLink}
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={copySignupLink}
              className="w-full"
            >
              {copied ? (
                <>
                  <Check className="mr-1 h-3 w-3" />
                  Copied Link
                </>
              ) : (
                <>
                  <Copy className="mr-1 h-3 w-3" />
                  Copy Link
                </>
              )}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export const ClassDistributionWidget = () => (
  <Card>
    <CardHeader>
      <CardTitle className="text-lg">Class Distribution</CardTitle>
    </CardHeader>
    <CardContent>
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <span className="text-sm">Martial Arts</span>
          <div className="flex items-center gap-2">
            <Progress value={65} className="w-20" />
            <span className="text-sm text-muted-foreground">65%</span>
          </div>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-sm">Fitness</span>
          <div className="flex items-center gap-2">
            <Progress value={25} className="w-20" />
            <span className="text-sm text-muted-foreground">25%</span>
          </div>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-sm">Youth Programs</span>
          <div className="flex items-center gap-2">
            <Progress value={10} className="w-20" />
            <span className="text-sm text-muted-foreground">10%</span>
          </div>
        </div>
      </div>
    </CardContent>
  </Card>
);

export const TopClassesWidget = () => (
  <Card>
    <CardHeader>
      <CardTitle className="text-lg">Top Classes</CardTitle>
    </CardHeader>
    <CardContent>
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <span className="text-sm">Brazilian Jiu-Jitsu</span>
          <Badge variant="secondary">28 students</Badge>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-sm">Muay Thai</span>
          <Badge variant="secondary">22 students</Badge>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-sm">Kids Karate</span>
          <Badge variant="secondary">18 students</Badge>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-sm">Boxing</span>
          <Badge variant="secondary">15 students</Badge>
        </div>
      </div>
    </CardContent>
  </Card>
);

export const EnrollmentTrendsWidget = () => (
  <Card>
    <CardHeader>
      <CardTitle className="text-lg">Enrollment Trends</CardTitle>
    </CardHeader>
    <CardContent>
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <span className="text-sm">This Month</span>
          <span className="text-sm font-semibold text-green-600">+12 students</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-sm">Last Month</span>
          <span className="text-sm text-muted-foreground">+8 students</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-sm">Growth Rate</span>
          <span className="text-sm font-semibold text-green-600">+15%</span>
        </div>
      </div>
    </CardContent>
  </Card>
);

export const ClassCapacityWidget = () => (
  <Card>
    <CardHeader>
      <CardTitle className="text-lg">Class Capacity</CardTitle>
    </CardHeader>
    <CardContent>
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <span className="text-sm">Overall Utilization</span>
          <div className="flex items-center gap-2">
            <Progress value={78} className="w-20" />
            <span className="text-sm text-muted-foreground">78%</span>
          </div>
        </div>
        <div className="text-xs text-muted-foreground">
          Average across all classes this week
        </div>
      </div>
    </CardContent>
  </Card>
);

export interface WidgetDefinition {
  id: string;
  name: string;
  component: React.ReactNode;
  defaultSize: {
    w: number;
    h: number;
  };
  category: 'stats' | 'actions' | 'charts' | 'info';
}

export const availableWidgets: WidgetDefinition[] = [
  {
    id: 'total_students',
    name: 'Total Students',
    component: <TotalStudentsWidget />,
    defaultSize: { w: 3, h: 2 },
    category: 'stats'
  },
  {
    id: 'classes_this_week',
    name: 'Classes This Week',
    component: <ClassesThisWeekWidget />,
    defaultSize: { w: 3, h: 2 },
    category: 'stats'
  },
  {
    id: 'monthly_revenue',
    name: 'Monthly Revenue',
    component: <MonthlyRevenueWidget />,
    defaultSize: { w: 3, h: 2 },
    category: 'stats'
  },
  {
    id: 'new_enrollments',
    name: 'New Enrollments',
    component: <NewEnrollmentsWidget />,
    defaultSize: { w: 3, h: 2 },
    category: 'stats'
  },
  {
    id: 'quick_actions',
    name: 'Quick Actions',
    component: <QuickActionsWidget />,
    defaultSize: { w: 6, h: 3 },
    category: 'actions'
  },
  {
    id: 'staff_invitation_code',
    name: 'Staff Invitation Code',
    component: <StaffInvitationCodeWidget />,
    defaultSize: { w: 6, h: 2 },
    category: 'info'
  },
  {
    id: 'parent_signup_link',
    name: 'Parent Signup Link',
    component: <ParentSignupLinkWidget />,
    defaultSize: { w: 12, h: 4 },
    category: 'info'
  },
  {
    id: 'class_distribution',
    name: 'Class Distribution',
    component: <ClassDistributionWidget />,
    defaultSize: { w: 4, h: 4 },
    category: 'charts'
  },
  {
    id: 'top_classes',
    name: 'Top Classes',
    component: <TopClassesWidget />,
    defaultSize: { w: 4, h: 4 },
    category: 'charts'
  },
  {
    id: 'enrollment_trends',
    name: 'Enrollment Trends',
    component: <EnrollmentTrendsWidget />,
    defaultSize: { w: 4, h: 4 },
    category: 'charts'
  },
  {
    id: 'class_capacity',
    name: 'Class Capacity',
    component: <ClassCapacityWidget />,
    defaultSize: { w: 12, h: 2 },
    category: 'charts'
  }
];
