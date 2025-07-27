
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { GraduationCap, CreditCard, TrendingUp, User, Calendar, Users } from "lucide-react";
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

interface ParentDashboardProps {
  onNavigateToTab?: (tabValue: string) => void;
}

export function ParentDashboard({ onNavigateToTab }: ParentDashboardProps) {
  const { user, profile } = useAuth();
  const [activeEnrollments, setActiveEnrollments] = useState<number>(0);
  const [studentsCount, setStudentsCount] = useState<number>(0);
  const [upcomingClasses, setUpcomingClasses] = useState<number>(0);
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
              classes!inner(
                id,
                name,
                day_of_week,
                start_time,
                end_time
              )
            `)
            .in('student_id', studentIds)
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
        } else {
          setActiveEnrollments(0);
          setUpcomingClasses(0);
        }
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
        setError('Failed to load dashboard data');
        setActiveEnrollments(0);
        setStudentsCount(0);
        setUpcomingClasses(0);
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
    if (onNavigateToTab) {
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
                <action.icon className="h-4 w-4" />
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
            <Calendar className="h-4 w-4 text-muted-foreground" />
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
            <Users className="h-4 w-4 text-muted-foreground" />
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
            <GraduationCap className="h-4 w-4 text-muted-foreground" />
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
          <div className="space-y-4">
            <div className="flex items-center space-x-4">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <div className="flex-1">
                <p className="text-sm font-medium">Payment processed successfully</p>
                <p className="text-xs text-muted-foreground">2 hours ago</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <div className="flex-1">
                <p className="text-sm font-medium">Emma enrolled in Advanced Gymnastics</p>
                <p className="text-xs text-muted-foreground">1 day ago</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
              <div className="flex-1">
                <p className="text-sm font-medium">New skill progress update available</p>
                <p className="text-xs text-muted-foreground">3 days ago</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
