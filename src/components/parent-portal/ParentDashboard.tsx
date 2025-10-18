
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { GraduationCap, CreditCard, TrendingUp, User, Calendar, Users } from "lucide-react";
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { formatDistanceToNow } from 'date-fns';
import { useNavigate, useParams } from 'react-router-dom';

interface RecentActivity {
  id: string;
  type: 'payment' | 'enrollment' | 'skill_update';
  description: string;
  timestamp: string;
  color: string;
  date: Date;
}

interface ParentDashboardProps {
  onNavigateToTab?: (tabValue: string) => void;
}

export function ParentDashboard({ onNavigateToTab }: ParentDashboardProps) {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const { gymSlug } = useParams<{ gymSlug: string }>();
  const isPortalSubdomain = window.location.hostname.startsWith('portal.');
  const [activeEnrollments, setActiveEnrollments] = useState<number>(0);
  const [studentsCount, setStudentsCount] = useState<number>(0);
  const [upcomingClasses, setUpcomingClasses] = useState<number>(0);
  const [recentActivities, setRecentActivities] = useState<RecentActivity[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!user?.id || !profile?.gym_id) {
        setLoading(false);
        return;
      }

      try {
        // Fetch students count for this parent
        const { count: studentCount, error: studentError } = await supabase
          .from('students')
          .select('*', { count: 'exact', head: true })
          .eq('parent_id', user.id)
          .eq('gym_id', profile.gym_id);
        
        if (studentError) throw studentError;
        setStudentsCount(studentCount || 0);

        // Fetch students data for enrollment and class counting
        const { data: studentData, error: studentDataError } = await supabase
          .from('students')
          .select('id')
          .eq('parent_id', user.id)
          .eq('gym_id', profile.gym_id);
        
        if (studentDataError) throw studentDataError;

        if (studentData && studentData.length > 0) {
          const studentIds = studentData.map(s => s.id);
          const today = new Date();

          // Count active enrollments for these students
          const { count: enrollmentCount, error: enrollmentError } = await supabase
            .from('enrollments')
            .select('*', { count: 'exact', head: true })
            .in('student_id', studentIds)
            .eq('active', true)
            .lte('start_date', today.toISOString())
            .or(`end_date.is.null,end_date.gte.${today.toISOString()}`);

          if (enrollmentError) throw enrollmentError;
          setActiveEnrollments(enrollmentCount || 0);

          // Calculate start and end of current week (Sunday to Saturday)
          const now = new Date();
          const startOfWeek = new Date(now);
          startOfWeek.setDate(now.getDate() - now.getDay());
          startOfWeek.setHours(0, 0, 0, 0);
          
          const endOfWeek = new Date(startOfWeek);
          endOfWeek.setDate(startOfWeek.getDate() + 6);
          endOfWeek.setHours(23, 59, 59, 999);

          // Get current day names for the week
          const weekDays = [];
          for (let i = 0; i < 7; i++) {
            const day = new Date(startOfWeek);
            day.setDate(startOfWeek.getDate() + i);
            weekDays.push(day.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase());
          }

          // Get active enrollments with class details
          const { data: enrollmentsWithClasses, error: enrollmentsWithClassesError } = await supabase
            .from('enrollments')
            .select(`
              id,
              classes(
                id,
                name,
                day_of_week,
                start_time,
                end_time
              )
            `)
            .in('student_id', studentIds)
            .eq('active', true)
            .lte('start_date', today.toISOString())
            .or(`end_date.is.null,end_date.gte.${today.toISOString()}`);

          if (enrollmentsWithClassesError) throw enrollmentsWithClassesError;

          // Count classes happening this week
          let weeklyClassCount = 0;
          if (enrollmentsWithClasses) {
            enrollmentsWithClasses.forEach((enrollment: any) => {
              const classData = enrollment.classes;
              if (classData && classData.day_of_week) {
                const classDayLower = classData.day_of_week.toLowerCase();
                if (weekDays.includes(classDayLower)) {
                  weeklyClassCount++;
                }
              }
            });
          }

          setUpcomingClasses(weeklyClassCount);

          // Fetch recent activities
          const activities: RecentActivity[] = [];

          // Fetch recent payments
          const { data: recentPayments, error: paymentsError } = await supabase
            .from('payments')
            .select('id, amount, payment_date, created_at')
            .eq('gym_id', profile.gym_id)
            .order('created_at', { ascending: false })
            .limit(5);

          if (!paymentsError && recentPayments) {
            recentPayments.forEach(payment => {
              activities.push({
                id: `payment-${payment.id}`,
                type: 'payment',
                description: `Payment of $${payment.amount} processed successfully`,
                timestamp: formatDistanceToNow(new Date(payment.created_at), { addSuffix: true }),
                color: 'bg-blue-500',
                date: new Date(payment.created_at)
              });
            });
          }

          // Fetch recent enrollments
          const { data: recentEnrollments, error: enrollmentsError } = await supabase
            .from('enrollments')
            .select(`
              id, 
              created_at,
              students!inner(first_name, last_name),
              classes!inner(name)
            `)
            .in('student_id', studentIds)
            .eq('active', true)
            .order('created_at', { ascending: false })
            .limit(5);

          if (!enrollmentsError && recentEnrollments) {
            recentEnrollments.forEach(enrollment => {
              const student = enrollment.students as any;
              const classInfo = enrollment.classes as any;
              activities.push({
                id: `enrollment-${enrollment.id}`,
                type: 'enrollment',
                description: `${student.first_name} enrolled in ${classInfo.name}`,
                timestamp: formatDistanceToNow(new Date(enrollment.created_at), { addSuffix: true }),
                color: 'bg-green-500',
                date: new Date(enrollment.created_at)
              });
            });
          }

          // Fetch recent skill updates
          const { data: recentSkillUpdates, error: skillsError } = await supabase
            .from('skill_ratings')
            .select(`
              id,
              updated_at,
              students!inner(first_name, last_name),
              skills!inner(name)
            `)
            .in('student_id', studentIds)
            .order('updated_at', { ascending: false })
            .limit(5);

          if (!skillsError && recentSkillUpdates) {
            recentSkillUpdates.forEach(skillUpdate => {
              const student = skillUpdate.students as any;
              const skill = skillUpdate.skills as any;
              activities.push({
                id: `skill-${skillUpdate.id}`,
                type: 'skill_update',
                description: `${student.first_name} made progress on ${skill.name}`,
                timestamp: formatDistanceToNow(new Date(skillUpdate.updated_at), { addSuffix: true }),
                color: 'bg-purple-500',
                date: new Date(skillUpdate.updated_at)
              });
            });
          }

          // Sort all activities by date and take the 3 most recent
          const sortedActivities = activities
            .sort((a, b) => b.date.getTime() - a.date.getTime())
            .slice(0, 3);

          setRecentActivities(sortedActivities);
        } else {
          setActiveEnrollments(0);
          setUpcomingClasses(0);
          setRecentActivities([]);
        }

        // Fetch announcements for the parent's gym
        const { data: announcementData, error: announcementError } = await supabase
          .from('announcements')
          .select('id, title, content, created_at')
          .eq('gym_id', profile.gym_id)
          .eq('is_active', true)
          .order('created_at', { ascending: false })
          .limit(3);

        if (!announcementError && announcementData) {
          const formattedAnnouncements = announcementData.map(announcement => ({
            ...announcement,
            timestamp: formatDistanceToNow(new Date(announcement.created_at), { addSuffix: true }),
          }));
          setAnnouncements(formattedAnnouncements);
        } else {
          setAnnouncements([]);
        }
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
        setError('Failed to load dashboard data');
        setActiveEnrollments(0);
        setStudentsCount(0);
        setUpcomingClasses(0);
        setRecentActivities([]);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user, profile]);

  const quickActions = [
    {
      title: "Enroll in Class",
      description: "Sign up your child for classes and activities",
      icon: GraduationCap,
      action: "enrollment",
      color: "bg-blue-50 text-blue-600"
    },
    {
      title: "Make a Payment",
      description: "Manage payments and billing information",
      icon: CreditCard,
      action: "payments",
      color: "bg-green-50 text-green-600"
    },
    {
      title: "View Skill Progress",
      description: "Track your child's learning and achievements",
      icon: TrendingUp,
      action: "progress",
      color: "bg-purple-50 text-purple-600"
    },
    {
      title: "Edit Profile",
      description: "Update your account and contact information",
      icon: User,
      action: "profile",
      color: "bg-orange-50 text-orange-600"
    }
  ];

  const handleQuickAction = (action: string) => {
    console.log(`Quick action clicked: ${action}`);
    
    // Handle navigation based on action
    if (action === 'enrollment') {
      const path = isPortalSubdomain ? `/${gymSlug}/classes` : `/${gymSlug}/parent-portal/classes`;
      navigate(path);
    } else if (action === 'payments' || action === 'progress' || action === 'profile') {
      const path = isPortalSubdomain ? `/${gymSlug}/account?tab=${action === 'payments' ? 'payments' : action}` : `/${gymSlug}/parent-portal/account?tab=${action === 'payments' ? 'payments' : action}`;
      navigate(path);
    } else if (onNavigateToTab) {
      onNavigateToTab(action);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Welcome to your Parent Portal</h2>
        <p className="text-muted-foreground">
          Manage your child's activities, track progress, and handle payments all in one place.
        </p>
      </div>

      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-2">
        {quickActions.map((action, index) => (
          <Card key={index} className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="space-y-1">
                <CardTitle className="text-base font-medium">
                  {action.title}
                </CardTitle>
                <CardDescription className="text-sm">
                  {action.description}
                </CardDescription>
              </div>
              <div className={`p-2 rounded-lg ${action.color}`}>
                <action.icon className="h-3 w-3" />
              </div>
            </CardHeader>
            <CardContent>
              <Button 
                onClick={() => handleQuickAction(action.action)}
                className="w-full"
                variant="outline"
              >
                Go
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Overview Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Active Enrollments
            </CardTitle>
            <Calendar className="h-3 w-3 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-2xl font-bold">...</div>
            ) : error ? (
              <div className="text-2xl font-bold text-destructive">--</div>
            ) : (
              <div className="text-2xl font-bold">{activeEnrollments}</div>
            )}
            <p className="text-xs text-muted-foreground">
              {error ? 'Error loading data' : 'Currently enrolled classes'}
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Students
            </CardTitle>
            <Users className="h-3 w-3 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-2xl font-bold">...</div>
            ) : error ? (
              <div className="text-2xl font-bold text-destructive">--</div>
            ) : (
              <div className="text-2xl font-bold">{studentsCount}</div>
            )}
            <p className="text-xs text-muted-foreground">
              {error ? 'Error loading data' : 'Children registered'}
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Upcoming Classes
            </CardTitle>
            <GraduationCap className="h-3 w-3 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-2xl font-bold">...</div>
            ) : error ? (
              <div className="text-2xl font-bold text-destructive">--</div>
            ) : (
              <div className="text-2xl font-bold">{upcomingClasses}</div>
            )}
            <p className="text-xs text-muted-foreground">
              {error ? 'Error loading data' : 'This week'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>
            Your latest updates and notifications
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-sm text-muted-foreground">Loading recent activity...</div>
          ) : error ? (
            <div className="text-sm text-destructive">Error loading recent activity</div>
          ) : recentActivities.length === 0 ? (
            <div className="text-sm text-muted-foreground">No recent activity</div>
          ) : (
            <div className="space-y-4">
              {recentActivities.map((activity) => (
                <div key={activity.id} className="flex items-center space-x-4">
                  <div className={`w-2 h-2 ${activity.color} rounded-full`}></div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">{activity.description}</p>
                    <p className="text-xs text-muted-foreground">{activity.timestamp}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Announcements */}
      <Card>
        <CardHeader>
          <CardTitle>Announcements</CardTitle>
          <CardDescription>
            Latest updates from your gym
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-sm text-muted-foreground">Loading announcements...</div>
          ) : error ? (
            <div className="text-sm text-destructive">Error loading announcements</div>
          ) : announcements.length === 0 ? (
            <div className="text-sm text-muted-foreground">No announcements available</div>
          ) : (
            <div className="space-y-4">
              {announcements.map((announcement) => (
                <div key={announcement.id} className="border-l-4 border-primary pl-4">
                  <h4 className="text-sm font-semibold">{announcement.title}</h4>
                  <p className="text-sm text-muted-foreground mt-1">{announcement.content}</p>
                  <p className="text-xs text-muted-foreground mt-2">{announcement.timestamp}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
