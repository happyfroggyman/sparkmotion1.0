import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { ChildCard } from "./ChildCard";
import { FamilyActivityTimeline } from "./FamilyActivityTimeline";
import { ParentAnnouncements } from "./ParentAnnouncements";
import { ParentPolicies } from "./ParentPolicies";
import { UserPlus, CreditCard, GraduationCap, Users } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface FamilyHubProps {
  onNavigateToTab: (tab: string) => void;
}

export function FamilyHub({ onNavigateToTab }: FamilyHubProps) {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState<any[]>([]);
  const [activeEnrollments, setActiveEnrollments] = useState(0);
  const [creditBalance, setCreditBalance] = useState(0);

  useEffect(() => {
    if (profile?.id) {
      fetchFamilyData();
    }
  }, [profile?.id]);

  const fetchFamilyData = async () => {
    try {
      setLoading(true);

      // Fetch students
      const { data: studentsData, error: studentsError } = await supabase
        .from('students')
        .select('*')
        .eq('parent_id', profile?.id);

      if (studentsError) throw studentsError;

      // Fetch enrollments count for each student
      const studentsWithEnrollments = await Promise.all(
        (studentsData || []).map(async (student) => {
          const { count } = await supabase
            .from('enrollments')
            .select('*', { count: 'exact', head: true })
            .eq('student_id', student.id)
            .eq('active', true)
            .gte('end_date', new Date().toISOString().split('T')[0]);

          return {
            ...student,
            activeEnrollmentsCount: count || 0
          };
        })
      );

      setStudents(studentsWithEnrollments);

      // Calculate total active enrollments
      const totalEnrollments = studentsWithEnrollments.reduce(
        (sum, student) => sum + student.activeEnrollmentsCount,
        0
      );
      setActiveEnrollments(totalEnrollments);

      // Fetch credit balance
      const { data: creditData } = await supabase
        .from('gym_credits_balance')
        .select('balance')
        .eq('user_id', profile?.id)
        .maybeSingle();

      setCreditBalance(creditData?.balance || 0);
    } catch (error: any) {
      console.error('Error fetching family data:', error);
      toast({
        title: "Error",
        description: "Failed to load family data",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const quickActions = [
    {
      title: "Add Child",
      description: "Register a new student",
      icon: UserPlus,
      onClick: () => onNavigateToTab("students"),
      color: "from-blue-500 to-cyan-500"
    },
    {
      title: "Enroll in Class",
      description: "Browse available classes",
      icon: GraduationCap,
      onClick: () => onNavigateToTab("classes"),
      color: "from-purple-500 to-pink-500"
    },
    {
      title: "Make Payment",
      description: "Manage payments & credits",
      icon: CreditCard,
      onClick: () => onNavigateToTab("payments"),
      color: "from-green-500 to-emerald-500"
    }
  ];

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-48 w-full" />
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div>
        <h1 className="text-3xl font-bold mb-2">Welcome back, {profile?.first_name || 'Parent'}!</h1>
        <p className="text-muted-foreground">Manage your family's activities and enrollments</p>
      </div>

      {/* Family Overview Card */}
      <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Family Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Children Registered</p>
              <p className="text-3xl font-bold">{students.length}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-1">Active Enrollments</p>
              <p className="text-3xl font-bold">{activeEnrollments}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-1">Account Balance</p>
              <p className="text-3xl font-bold">${creditBalance.toFixed(2)}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid md:grid-cols-3 gap-4">
        {quickActions.map((action) => (
          <Card
            key={action.title}
            className="cursor-pointer hover:shadow-lg transition-all hover:-translate-y-1 border-2 hover:border-primary/50"
            onClick={action.onClick}
          >
            <CardContent className="p-6">
              <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${action.color} flex items-center justify-center mb-4`}>
                <action.icon className="h-6 w-6 text-white" />
              </div>
              <h3 className="font-semibold text-lg mb-1">{action.title}</h3>
              <p className="text-sm text-muted-foreground">{action.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Children Cards */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold">Your Children</h2>
          <Button onClick={() => onNavigateToTab("students")} variant="outline">
            <UserPlus className="h-4 w-4 mr-2" />
            Add Child
          </Button>
        </div>

        {students.length === 0 ? (
          <Card className="p-12 text-center">
            <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">No children registered yet</h3>
            <p className="text-muted-foreground mb-4">
              Get started by adding your first child to begin enrolling in classes
            </p>
            <Button onClick={() => onNavigateToTab("students")}>
              <UserPlus className="h-4 w-4 mr-2" />
              Add Your First Child
            </Button>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {students.map((student) => (
              <ChildCard
                key={student.id}
                student={student}
                onEnroll={() => onNavigateToTab("classes")}
                onViewProgress={() => onNavigateToTab("progress")}
              />
            ))}
          </div>
        )}
      </div>

      {/* Policies & Agreements */}
      <ParentPolicies />

      {/* Recent Activity */}
      <FamilyActivityTimeline studentIds={students.map(s => s.id)} />

      {/* Gym Announcements */}
      <ParentAnnouncements />
    </div>
  );
}
