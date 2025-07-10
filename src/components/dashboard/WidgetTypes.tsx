
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Copy, Check, Users, Calendar, TrendingUp, BarChart3, Settings, Link } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';

export interface WidgetDefinition {
  id: string;
  name: string;
  description: string;
  component: React.ComponentType;
  category: 'analytics' | 'management' | 'quick-actions';
}

interface TotalStudentsWidgetProps { }

const TotalStudentsWidget: React.FC<TotalStudentsWidgetProps> = () => {
  const [totalStudents, setTotalStudents] = useState<number>(0);
  const { user } = useAuth();

  useEffect(() => {
    const fetchTotalStudents = async () => {
      if (!user) return;

      try {
        const { data, error } = await supabase
          .from('students')
          .select('*', { count: 'exact' })
          .eq('gym_id', user.user_metadata.gym_id);

        if (error) {
          console.error("Error fetching total students:", error);
          return;
        }

        setTotalStudents(data ? data.length : 0);
      } catch (error) {
        console.error("Unexpected error fetching total students:", error);
      }
    };

    fetchTotalStudents();
  }, [user]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Total Students</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{totalStudents}</div>
      </CardContent>
    </Card>
  );
};

interface QuickActionsWidgetProps { }

const QuickActionsWidget: React.FC<QuickActionsWidgetProps> = () => {
  const navigate = useNavigate();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Quick Actions</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col space-y-2">
        <Button variant="outline" onClick={() => navigate('/students')}>
          Manage Students
        </Button>
        <Button variant="outline" onClick={() => navigate('/classes')}>
          Schedule Classes
        </Button>
        <Button variant="outline" onClick={() => navigate('/staff')}>
          Manage Staff
        </Button>
      </CardContent>
    </Card>
  );
};

interface ParentSignupLinkWidgetProps { }

const ParentSignupLinkWidget: React.FC<ParentSignupLinkWidgetProps> = () => {
  const [signupLink, setSignupLink] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    if (user && user.user_metadata && user.user_metadata.gym_id) {
      const fetchGymData = async () => {
        const { data, error } = await supabase
          .from('gyms')
          .select('parent_signup_code')
          .eq('id', user.user_metadata.gym_id)
          .single();

        if (error) {
          console.error("Error fetching gym data:", error);
          return;
        }

        if (data && data.parent_signup_code) {
          setSignupLink(`${window.location.origin}/parent-signup/${data.parent_signup_code}`);
        }
      };

      fetchGymData();
    }
  }, [user]);

  const handleCopyClick = () => {
    navigator.clipboard.writeText(signupLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Parent Signup Link</CardTitle>
      </CardHeader>
      <CardContent>
        {signupLink ? (
          <div className="flex items-center justify-between">
            <a href={signupLink} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">
              {signupLink}
            </a>
            <Button variant="secondary" size="icon" onClick={handleCopyClick}>
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
        ) : (
          <div>Loading signup link...</div>
        )}
      </CardContent>
    </Card>
  );
};

interface StaffInvitationCodeWidgetProps { }

const StaffInvitationCodeWidget: React.FC<StaffInvitationCodeWidgetProps> = () => {
  const [invitationCode, setInvitationCode] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    if (user && user.user_metadata && user.user_metadata.gym_id) {
      const fetchGymData = async () => {
        const { data, error } = await supabase
          .from('gyms')
          .select('signup_code')
          .eq('id', user.user_metadata.gym_id)
          .single();

        if (error) {
          console.error("Error fetching gym data:", error);
          return;
        }

        if (data && data.signup_code) {
          setInvitationCode(data.signup_code);
        }
      };

      fetchGymData();
    }
  }, [user]);

  const handleCopyClick = () => {
    navigator.clipboard.writeText(invitationCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Staff Invitation Code</CardTitle>
      </CardHeader>
      <CardContent>
        {invitationCode ? (
          <div className="flex items-center justify-between">
            <span>{invitationCode}</span>
            <Button variant="secondary" size="icon" onClick={handleCopyClick}>
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
        ) : (
          <div>Loading invitation code...</div>
        )}
      </CardContent>
    </Card>
  );
};

interface ClassDistributionWidgetProps { }

const ClassDistributionWidget: React.FC<ClassDistributionWidgetProps> = () => {
  const [classCounts, setClassCounts] = useState<{ [className: string]: number }>({});
  const { user } = useAuth();

  useEffect(() => {
    const fetchClassDistribution = async () => {
      if (!user) return;

      try {
        const { data, error } = await supabase
          .from('classes')
          .select('name', { count: 'exact' })
          .eq('gym_id', user.user_metadata.gym_id);

        if (error) {
          console.error("Error fetching class distribution:", error);
          return;
        }

        const counts: { [className: string]: number } = {};
        if (data) {
          data.forEach((classItem: any) => {
            counts[classItem.name] = (counts[classItem.name] || 0) + 1;
          });
        }
        setClassCounts(counts);
      } catch (error) {
        console.error("Unexpected error fetching class distribution:", error);
      }
    };

    fetchClassDistribution();
  }, [user]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Class Distribution</CardTitle>
      </CardHeader>
      <CardContent>
        <ul>
          {Object.entries(classCounts).map(([className, count]) => (
            <li key={className} className="flex items-center justify-between py-1">
              <span>{className}</span>
              <span className="font-bold">{count}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
};

interface TopClassesWidgetProps { }

const TopClassesWidget: React.FC<TopClassesWidgetProps> = () => {
  const [topClasses, setTopClasses] = useState<any[]>([]);
  const { user } = useAuth();

  useEffect(() => {
    const fetchTopClasses = async () => {
      if (!user) return;

      try {
        const { data, error } = await supabase
          .from('classes')
          .select('name, id')
          .eq('gym_id', user.user_metadata.gym_id);

        if (error) {
          console.error("Error fetching classes:", error);
          return;
        }

        if (data) {
          const classEnrollmentCounts: { [classId: string]: number } = {};
          for (const classItem of data) {
            const { data: studentData, error: studentError } = await supabase
              .from('enrollments')
              .select('*', { count: 'exact' })
              .eq('class_id', classItem.id);

            if (studentError) {
              console.error(`Error fetching students for class ${classItem.name}:`, studentError);
              continue;
            }

            classEnrollmentCounts[classItem.name] = studentData ? studentData.length : 0;
          }

          const sortedClasses = Object.entries(classEnrollmentCounts)
            .sort(([, countA], [, countB]) => countB - countA)
            .slice(0, 5)
            .map(([className, count]) => ({ name: className, count }));

          setTopClasses(sortedClasses);
        }
      } catch (error) {
        console.error("Unexpected error fetching top classes:", error);
      }
    };

    fetchTopClasses();
  }, [user]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Top Classes</CardTitle>
      </CardHeader>
      <CardContent>
        <ul>
          {topClasses.map((classItem, index) => (
            <li key={index} className="flex items-center justify-between py-1">
              <span>{classItem.name}</span>
              <span className="font-bold">{classItem.count}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
};

interface EnrollmentTrendsWidgetProps { }

const EnrollmentTrendsWidget: React.FC<EnrollmentTrendsWidgetProps> = () => {
  const [enrollmentData, setEnrollmentData] = useState<any[]>([]);
  const { user } = useAuth();

  useEffect(() => {
    const fetchEnrollmentTrends = async () => {
      if (!user) return;

      try {
        const { data, error } = await supabase
          .from('students')
          .select('created_at')
          .eq('gym_id', user.user_metadata.gym_id);

        if (error) {
          console.error("Error fetching enrollment data:", error);
          return;
        }

        if (data) {
          const monthlyEnrollments: { [month: string]: number } = {};
          data.forEach((student: any) => {
            const month = new Date(student.created_at).toLocaleDateString('default', { month: 'long', year: 'numeric' });
            monthlyEnrollments[month] = (monthlyEnrollments[month] || 0) + 1;
          });

          const sortedEnrollments = Object.entries(monthlyEnrollments)
            .sort(([monthA], [monthB]) => new Date(monthA).getTime() - new Date(monthB).getTime())
            .map(([month, count]) => ({ month, count }));

          setEnrollmentData(sortedEnrollments);
        }
      } catch (error) {
        console.error("Unexpected error fetching enrollment trends:", error);
      }
    };

    fetchEnrollmentTrends();
  }, [user]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Enrollment Trends</CardTitle>
      </CardHeader>
      <CardContent>
        {enrollmentData.length > 0 ? (
          <ul>
            {enrollmentData.map((item, index) => (
              <li key={index} className="flex items-center justify-between py-1">
                <span>{item.month}</span>
                <span className="font-bold">{item.count}</span>
              </li>
            ))}
          </ul>
        ) : (
          <div>No enrollment data available.</div>
        )}
      </CardContent>
    </Card>
  );
};

interface ClassCapacityWidgetProps { }

const ClassCapacityWidget: React.FC<ClassCapacityWidgetProps> = () => {
  const [classCapacities, setClassCapacities] = useState<any[]>([]);
  const { user } = useAuth();

  useEffect(() => {
    const fetchClassCapacities = async () => {
      if (!user) return;

      try {
        const { data: classesData, error: classesError } = await supabase
          .from('classes')
          .select('id, name, max_students')
          .eq('gym_id', user.user_metadata.gym_id);

        if (classesError) {
          console.error("Error fetching classes:", classesError);
          return;
        }

        if (classesData) {
          const capacities = [];
          for (const classItem of classesData) {
            const { data: studentData, error: studentError } = await supabase
              .from('enrollments')
              .select('*', { count: 'exact' })
              .eq('class_id', classItem.id);

            if (studentError) {
              console.error(`Error fetching students for class ${classItem.name}:`, studentError);
              continue;
            }

            const enrolledCount = studentData ? studentData.length : 0;
            capacities.push({
              name: classItem.name,
              enrolled: enrolledCount,
              capacity: classItem.max_students,
            });
          }
          setClassCapacities(capacities);
        }
      } catch (error) {
        console.error("Unexpected error fetching class capacities:", error);
      }
    };

    fetchClassCapacities();
  }, [user]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Class Capacity</CardTitle>
      </CardHeader>
      <CardContent>
        <ul>
          {classCapacities.map((classItem, index) => (
            <li key={index} className="flex items-center justify-between py-1">
              <span>{classItem.name}</span>
              <span>
                {classItem.enrolled} / {classItem.capacity}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
};

export const widgetDefinitions: WidgetDefinition[] = [
  {
    id: 'total_students',
    name: 'Total Students',
    description: 'Display the total number of students',
    component: TotalStudentsWidget,
    category: 'analytics'
  },
  {
    id: 'quick_actions',
    name: 'Quick Actions',
    description: 'Quick access to common tasks',
    component: QuickActionsWidget,
    category: 'quick-actions'
  },
  {
    id: 'parent_signup_link',
    name: 'Parent Signup Link',
    description: 'Link for parents to sign up their children',
    component: ParentSignupLinkWidget,
    category: 'management'
  },
  {
    id: 'staff_invitation_code',
    name: 'Staff Invitation Code',
    description: 'Code for inviting new staff members',
    component: StaffInvitationCodeWidget,
    category: 'management'
  },
  {
    id: 'class_distribution',
    name: 'Class Distribution',
    description: 'Distribution of students across classes',
    component: ClassDistributionWidget,
    category: 'analytics'
  },
  {
    id: 'top_classes',
    name: 'Top Classes',
    description: 'Most popular classes',
    component: TopClassesWidget,
    category: 'analytics'
  },
  {
    id: 'enrollment_trends',
    name: 'Enrollment Trends',
    description: 'Trends in student enrollment',
    component: EnrollmentTrendsWidget,
    category: 'analytics'
  },
  {
    id: 'class_capacity',
    name: 'Class Capacity',
    description: 'Current capacity of classes',
    component: ClassCapacityWidget,
    category: 'analytics'
  }
];
