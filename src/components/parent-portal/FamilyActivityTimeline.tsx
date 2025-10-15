import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { Activity, CreditCard, GraduationCap, TrendingUp } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ScrollArea } from "@/components/ui/scroll-area";

interface ActivityItem {
  id: string;
  type: 'enrollment' | 'payment' | 'skill_update';
  description: string;
  timestamp: string;
  studentName?: string;
  icon: any;
  color: string;
}

interface FamilyActivityTimelineProps {
  studentIds: string[];
}

export function FamilyActivityTimeline({ studentIds }: FamilyActivityTimelineProps) {
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (studentIds.length > 0) {
      fetchActivities();
    } else {
      setActivities([]);
      setLoading(false);
    }
  }, [studentIds]);

  const fetchActivities = async () => {
    try {
      setLoading(true);
      const allActivities: ActivityItem[] = [];

      // Fetch recent enrollments
      const { data: enrollments } = await supabase
        .from('enrollments')
        .select(`
          id,
          created_at,
          student_id,
          students!inner(first_name, last_name),
          classes!inner(name)
        `)
        .in('student_id', studentIds)
        .eq('active', true)
        .order('created_at', { ascending: false })
        .limit(5);

      if (enrollments) {
        enrollments.forEach((enrollment: any) => {
          allActivities.push({
            id: enrollment.id,
            type: 'enrollment',
            description: `Enrolled in ${enrollment.classes.name}`,
            timestamp: enrollment.created_at,
            studentName: `${enrollment.students.first_name} ${enrollment.students.last_name}`,
            icon: GraduationCap,
            color: 'text-blue-500'
          });
        });
      }

      // Fetch recent payments
      const { data: payments } = await supabase
        .from('payments')
        .select(`
          id,
          created_at,
          amount,
          description,
          student_id,
          students!inner(first_name, last_name)
        `)
        .in('student_id', studentIds)
        .order('created_at', { ascending: false })
        .limit(5);

      if (payments) {
        payments.forEach((payment: any) => {
          allActivities.push({
            id: payment.id,
            type: 'payment',
            description: `Payment of $${payment.amount.toFixed(2)} - ${payment.description || 'Class fee'}`,
            timestamp: payment.created_at,
            studentName: `${payment.students.first_name} ${payment.students.last_name}`,
            icon: CreditCard,
            color: 'text-green-500'
          });
        });
      }

      // Fetch recent skill updates
      const { data: skillUpdates } = await supabase
        .from('skill_ratings')
        .select(`
          id,
          created_at,
          rating,
          student_id,
          students!inner(first_name, last_name),
          skills!inner(name)
        `)
        .in('student_id', studentIds)
        .order('created_at', { ascending: false })
        .limit(5);

      if (skillUpdates) {
        skillUpdates.forEach((update: any) => {
          allActivities.push({
            id: update.id,
            type: 'skill_update',
            description: `${update.skills.name} updated to ${update.rating}/5`,
            timestamp: update.created_at,
            studentName: `${update.students.first_name} ${update.students.last_name}`,
            icon: TrendingUp,
            color: 'text-purple-500'
          });
        });
      }

      // Sort all activities by timestamp
      allActivities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

      setActivities(allActivities.slice(0, 10));
    } catch (error) {
      console.error('Error fetching activities:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Loading activities...</p>
        </CardContent>
      </Card>
    );
  }

  if (activities.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6">
            <Activity className="h-12 w-12 mx-auto mb-3 text-muted-foreground" />
            <p className="text-muted-foreground">No recent activity to display</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          Recent Activity
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[400px] pr-4">
          <div className="space-y-4">
            {activities.map((activity, index) => (
              <div key={activity.id} className="flex gap-4">
                <div className="relative">
                  <div className={`w-10 h-10 rounded-full bg-secondary flex items-center justify-center ${activity.color}`}>
                    <activity.icon className="h-5 w-5" />
                  </div>
                  {index < activities.length - 1 && (
                    <div className="absolute left-5 top-10 bottom-0 w-px bg-border" style={{ height: '100%' }} />
                  )}
                </div>
                
                <div className="flex-1 pb-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium">{activity.description}</p>
                      {activity.studentName && (
                        <p className="text-sm text-muted-foreground">{activity.studentName}</p>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      {formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
