
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  LineChart,
  Line,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { GraduationCap, FileChartLine, ArrowUp, ArrowDown } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { getMonthRangeFromString, formatYearMonth } from "@/utils/dateUtils";
import { toast } from "@/hooks/use-toast";
import { useEffect } from "react";

// Mock data for performance reports
const STUDENT_PROGRESS_DATA = [
  { month: 'Jan', beginners: 25, intermediate: 30, advanced: 15 },
  { month: 'Feb', beginners: 20, intermediate: 35, advanced: 20 },
  { month: 'Mar', beginners: 15, intermediate: 35, advanced: 25 },
  { month: 'Apr', beginners: 12, intermediate: 30, advanced: 35 },
  { month: 'May', beginners: 10, intermediate: 25, advanced: 40 },
  { month: 'Jun', beginners: 8, intermediate: 22, advanced: 45 },
];

const INSTRUCTOR_RATINGS = [
  { name: 'Sarah Johnson', subject: 'Yoga', rating: 4.8, classes: 24, students: 216 },
  { name: 'Mike Peterson', subject: 'Cardio', rating: 4.7, classes: 22, students: 198 },
  { name: 'David Miller', subject: 'Strength', rating: 4.9, classes: 20, students: 180 },
  { name: 'Emma Wilson', subject: 'Dance', rating: 4.6, classes: 18, students: 162 },
  { name: 'Robert Chen', subject: 'Martial Arts', rating: 4.7, classes: 15, students: 135 },
];

const SKILL_METRICS = [
  { subject: 'Technique', A: 90, B: 75, fullMark: 100 },
  { subject: 'Strength', A: 85, B: 80, fullMark: 100 },
  { subject: 'Flexibility', A: 95, B: 65, fullMark: 100 },
  { subject: 'Endurance', A: 80, B: 85, fullMark: 100 },
  { subject: 'Focus', A: 88, B: 82, fullMark: 100 },
  { subject: 'Teamwork', A: 92, B: 78, fullMark: 100 },
];

export function PerformanceReport() {
  const { gymData } = useAuth();
  const gymId = gymData?.id;

  const { data: satisfactionData, isLoading: satisfactionLoading, error: satisfactionError } = useQuery({
    queryKey: ['averageSatisfaction', gymId],
    queryFn: async () => {
      if (!gymId) {
        console.error('No gym ID available for satisfaction query');
        throw new Error('No gym ID available');
      }

      console.log('Querying satisfaction ratings for gym:', gymId);
      
      const now = new Date();
      const currentMonth = formatYearMonth(now);
      const lastMonth = formatYearMonth(new Date(now.getFullYear(), now.getMonth() - 1));

      // Get month ranges with correct end dates
      const currentRange = getMonthRangeFromString(currentMonth);
      const lastRange = getMonthRangeFromString(lastMonth);

      console.log('Date ranges - Current month:', currentRange, 'Last month:', lastRange);

      // Get current month ratings
      const { data: currentData, error: currentError } = await supabase
        .from('ratings')
        .select('satisfaction_rating')
        .eq('gym_id', gymId)
        .gte('created_at', currentRange.start)
        .lte('created_at', currentRange.end);
      
      if (currentError) {
        console.error('Current month query error:', currentError);
        throw new Error(`Failed to fetch current month ratings: ${currentError.message}`);
      }

      console.log('Current month ratings data:', currentData);

      // Get previous month ratings
      const { data: lastData, error: lastError } = await supabase
        .from('ratings')
        .select('satisfaction_rating')
        .eq('gym_id', gymId)
        .gte('created_at', lastRange.start)
        .lte('created_at', lastRange.end);
      
      if (lastError) {
        console.error('Last month query error:', lastError);
        throw new Error(`Failed to fetch last month ratings: ${lastError.message}`);
      }

      console.log('Last month ratings data:', lastData);

      const currentAvg = currentData.length > 0 
        ? currentData.reduce((sum, r) => sum + r.satisfaction_rating, 0) / currentData.length 
        : 0;
      
      const lastAvg = lastData.length > 0 
        ? lastData.reduce((sum, r) => sum + r.satisfaction_rating, 0) / lastData.length 
        : 0;
      
      const trend = currentAvg - lastAvg;

      console.log('Calculated satisfaction metrics:', {
        currentAvg,
        lastAvg,
        trend,
        currentCount: currentData.length,
        lastCount: lastData.length
      });

      return { currentAvg, trend, currentCount: currentData.length, lastCount: lastData.length };
    },
    enabled: !!gymId,
    retry: 1,
  });

  const { data: instructorRatingData, isLoading: instructorLoading, error: instructorError } = useQuery({
    queryKey: ['averageInstructorRating', gymId],
    queryFn: async () => {
      if (!gymId) {
        console.error('No gym ID available for instructor rating query');
        throw new Error('No gym ID available');
      }

      console.log('Querying instructor ratings for gym:', gymId);
      
      const now = new Date();
      const currentMonth = formatYearMonth(now);
      const lastMonth = formatYearMonth(new Date(now.getFullYear(), now.getMonth() - 1));

      // Get month ranges with correct end dates
      const currentRange = getMonthRangeFromString(currentMonth);
      const lastRange = getMonthRangeFromString(lastMonth);

      console.log('Instructor rating date ranges - Current month:', currentRange, 'Last month:', lastRange);

      // Get current month instructor ratings
      const { data: currentData, error: currentError } = await supabase
        .from('ratings')
        .select('instructor_rating')
        .eq('gym_id', gymId)
        .gte('created_at', currentRange.start)
        .lte('created_at', currentRange.end);
      
      if (currentError) {
        console.error('Current month instructor rating query error:', currentError);
        throw new Error(`Failed to fetch current month instructor ratings: ${currentError.message}`);
      }

      console.log('Current month instructor ratings data:', currentData);

      // Get previous month instructor ratings
      const { data: lastData, error: lastError } = await supabase
        .from('ratings')
        .select('instructor_rating')
        .eq('gym_id', gymId)
        .gte('created_at', lastRange.start)
        .lte('created_at', lastRange.end);
      
      if (lastError) {
        console.error('Last month instructor rating query error:', lastError);
        throw new Error(`Failed to fetch last month instructor ratings: ${lastError.message}`);
      }

      console.log('Last month instructor ratings data:', lastData);

      const currentAvg = currentData.length > 0 
        ? currentData.reduce((sum, r) => sum + r.instructor_rating, 0) / currentData.length 
        : 0;
      
      const lastAvg = lastData.length > 0 
        ? lastData.reduce((sum, r) => sum + r.instructor_rating, 0) / lastData.length 
        : 0;
      
      const trend = currentAvg - lastAvg;

      console.log('Calculated instructor rating metrics:', {
        currentAvg,
        lastAvg,
        trend,
        currentCount: currentData.length,
        lastCount: lastData.length
      });

      return { currentAvg, trend, currentCount: currentData.length, lastCount: lastData.length };
    },
    enabled: !!gymId,
    retry: 1,
  });

  const { data: completionRateData, isLoading: completionLoading, error: completionError } = useQuery({
    queryKey: ['classCompletionRate', gymId],
    queryFn: async () => {
      if (!gymId) {
        console.error('No gym ID available for completion rate query');
        throw new Error('No gym ID available');
      }

      console.log('Querying class completion rate for gym:', gymId);
      
      const now = new Date();
      const currentMonth = formatYearMonth(now);
      const lastMonth = formatYearMonth(new Date(now.getFullYear(), now.getMonth() - 1));

      // Get month ranges with correct end dates
      const currentRange = getMonthRangeFromString(currentMonth);
      const lastRange = getMonthRangeFromString(lastMonth);

      console.log('Completion rate date ranges - Current month:', currentRange, 'Last month:', lastRange);

      // Get current month enrollments
      const { data: currentEnrollments, error: currentEnrollError } = await supabase
        .from('enrollments')
        .select('id, class_id, start_date, end_date')
        .eq('gym_id', gymId)
        .gte('created_at', currentRange.start)
        .lte('created_at', currentRange.end);
      
      if (currentEnrollError) {
        console.error('Current month enrollments query error:', currentEnrollError);
        throw new Error(`Failed to fetch current month enrollments: ${currentEnrollError.message}`);
      }

      console.log('Current month enrollments data:', currentEnrollments);

      // Get previous month enrollments
      const { data: lastEnrollments, error: lastEnrollError } = await supabase
        .from('enrollments')
        .select('id, class_id, start_date, end_date')
        .eq('gym_id', gymId)
        .gte('created_at', lastRange.start)
        .lte('created_at', lastRange.end);
      
      if (lastEnrollError) {
        console.error('Last month enrollments query error:', lastEnrollError);
        throw new Error(`Failed to fetch last month enrollments: ${lastEnrollError.message}`);
      }

      console.log('Last month enrollments data:', lastEnrollments);

      // Calculate completion rates based on end_date
      const currentCompleted = currentEnrollments.filter(e => 
        e.end_date && new Date(e.end_date) < now
      ).length;
      const currentTotal = currentEnrollments.length;
      const currentRate = currentTotal > 0 ? (currentCompleted / currentTotal) * 100 : 0;

      const lastCompleted = lastEnrollments.filter(e => 
        e.end_date && new Date(e.end_date) < now
      ).length;
      const lastTotal = lastEnrollments.length;
      const lastRate = lastTotal > 0 ? (lastCompleted / lastTotal) * 100 : 0;
      
      const trend = currentRate - lastRate;

      console.log('Calculated completion rate metrics:', {
        currentRate,
        lastRate,
        trend,
        currentCompleted,
        currentTotal,
        lastCompleted,
        lastTotal
      });

      return { 
        currentRate, 
        trend, 
        currentCompleted, 
        currentTotal, 
        lastCompleted, 
        lastTotal 
      };
    },
    enabled: !!gymId,
    retry: 1,
  });

  const { data: progressData, isLoading: progressLoading, error: progressError } = useQuery({
    queryKey: ['studentProgress', gymId],
    queryFn: async () => {
      if (!gymId) {
        console.error('No gym ID available for student progress query');
        throw new Error('No gym ID available');
      }

      console.log('Querying student progress for gym:', gymId);
      
      // Generate last 6 months
      const months = [];
      const now = new Date();
      for (let i = 5; i >= 0; i--) {
        const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const monthStr = date.toISOString().slice(0, 7); // e.g., '2025-07'
        months.push(monthStr);
      }

      console.log('Analyzing months:', months);

      const progressData = await Promise.all(months.map(async (month) => {
        const monthRange = getMonthRangeFromString(month);

        console.log(`Querying enrollments for ${month}: ${monthRange.start} to ${monthRange.end}`);

        // Get enrollments for this month
        const { data: enrollments, error: enrollError } = await supabase
          .from('enrollments')
          .select('student_id')
          .eq('gym_id', gymId)
          .gte('start_date', monthRange.start)
          .lte('start_date', monthRange.end);

        if (enrollError) {
          console.error(`Error fetching enrollments for ${month}:`, enrollError);
          return {
            month: new Date(month).toLocaleString('default', { month: 'short' }),
            beginners: 0,
            intermediate: 0,
            advanced: 0,
          };
        }

        console.log(`Enrollments for ${month}:`, enrollments);

        if (!enrollments || enrollments.length === 0) {
          return {
            month: new Date(month).toLocaleString('default', { month: 'short' }),
            beginners: 0,
            intermediate: 0,
            advanced: 0,
          };
        }

        // Get unique student IDs
        const studentIds = [...new Set(enrollments.map(e => e.student_id))];
        
        console.log(`Unique student IDs for ${month}:`, studentIds);

        // Get users with their skill levels
        const { data: students, error: studentsError } = await supabase
          .from('students')
          .select('skill_level')
          .in('id', studentIds);

        if (studentsError) {
          console.error(`Error fetching students for ${month}:`, studentsError);
          return {
            month: new Date(month).toLocaleString('default', { month: 'short' }),
            beginners: 0,
            intermediate: 0,
            advanced: 0,
          };
        }

        console.log(`Students data for ${month}:`, students);

        // Count by skill level
        const counts = { beginners: 0, intermediate: 0, advanced: 0 };
        
        students?.forEach(student => {
          const skillLevel = student.skill_level?.toLowerCase();
          if (skillLevel === 'beginner' || skillLevel === 'beginners') {
            counts.beginners++;
          } else if (skillLevel === 'intermediate') {
            counts.intermediate++;
          } else if (skillLevel === 'advanced') {
            counts.advanced++;
          }
        });

        console.log(`Skill level counts for ${month}:`, counts);

        return {
          month: new Date(month).toLocaleString('default', { month: 'short' }),
          beginners: counts.beginners,
          intermediate: counts.intermediate,
          advanced: counts.advanced,
        };
      }));

      console.log('Final progress data:', progressData);
      return progressData;
    },
    enabled: !!gymId,
    retry: 1,
  });

  const { data: skillMetricsData, isLoading: skillMetricsLoading, error: skillMetricsError } = useQuery({
    queryKey: ['studentSkillMetrics', gymId],
    queryFn: async () => {
      if (!gymId) {
        console.error('No gym ID available for skill metrics query');
        throw new Error('No gym ID available');
      }

      console.log('Querying student skill metrics for gym:', gymId);
      
      const now = new Date();
      const currentMonth = formatYearMonth(now);
      const threeMonthsAgo = formatYearMonth(new Date(now.getFullYear(), now.getMonth() - 3));

      // Get month ranges with correct end dates
      const currentRange = getMonthRangeFromString(currentMonth);
      const pastRange = getMonthRangeFromString(threeMonthsAgo);

      console.log('Skill metrics date ranges - Current month:', currentRange, 'Three months ago:', pastRange);

      // Get current month enrollments
      const { data: currentEnrollments, error: currentEnrollError } = await supabase
        .from('enrollments')
        .select('student_id')
        .eq('gym_id', gymId)
        .gte('created_at', currentRange.start)
        .lte('created_at', currentRange.end);
      
      if (currentEnrollError) {
        console.error('Current month enrollments query error:', currentEnrollError);
        throw new Error(`Failed to fetch current month enrollments: ${currentEnrollError.message}`);
      }

      console.log('Current month enrollments for skill metrics:', currentEnrollments);

      // Get three months ago enrollments
      const { data: pastEnrollments, error: pastEnrollError } = await supabase
        .from('enrollments')
        .select('student_id')
        .eq('gym_id', gymId)
        .gte('created_at', pastRange.start)
        .lte('created_at', pastRange.end);
      
      if (pastEnrollError) {
        console.error('Past month enrollments query error:', pastEnrollError);
        throw new Error(`Failed to fetch past month enrollments: ${pastEnrollError.message}`);
      }

      console.log('Past month enrollments for skill metrics:', pastEnrollments);

      // Get unique student IDs
      const currentStudentIds = [...new Set(currentEnrollments?.map(e => e.student_id) || [])];
      const pastStudentIds = [...new Set(pastEnrollments?.map(e => e.student_id) || [])];

      console.log('Current student IDs:', currentStudentIds);
      console.log('Past student IDs:', pastStudentIds);

      // Get students with their skill levels
      const { data: currentStudents, error: currentStudentsError } = await supabase
        .from('students')
        .select('skill_level')
        .in('id', currentStudentIds);

      if (currentStudentsError) {
        console.error('Current students query error:', currentStudentsError);
        throw new Error(`Failed to fetch current students: ${currentStudentsError.message}`);
      }

      const { data: pastStudents, error: pastStudentsError } = await supabase
        .from('students')
        .select('skill_level')
        .in('id', pastStudentIds);

      if (pastStudentsError) {
        console.error('Past students query error:', pastStudentsError);
        throw new Error(`Failed to fetch past students: ${pastStudentsError.message}`);
      }

      console.log('Current students skill data:', currentStudents);
      console.log('Past students skill data:', pastStudents);

      // Map skill level to metric scores
      const mapSkillToMetric = (skillLevel: string | null) => {
        switch (skillLevel?.toLowerCase()) {
          case 'beginner':
          case 'beginners':
            return { Technique: 60, Strength: 50, Flexibility: 70, Endurance: 40, Focus: 65, Teamwork: 55 };
          case 'intermediate':
            return { Technique: 80, Strength: 75, Flexibility: 85, Endurance: 70, Focus: 80, Teamwork: 75 };
          case 'advanced':
            return { Technique: 95, Strength: 90, Flexibility: 95, Endurance: 85, Focus: 90, Teamwork: 85 };
          default:
            return { Technique: 50, Strength: 50, Flexibility: 50, Endurance: 50, Focus: 50, Teamwork: 50 };
        }
      };

      // Calculate averages for current period
      const currentMetrics = { Technique: 0, Strength: 0, Flexibility: 0, Endurance: 0, Focus: 0, Teamwork: 0 };
      const currentCount = currentStudents?.length || 0;

      currentStudents?.forEach(student => {
        const metrics = mapSkillToMetric(student.skill_level);
        Object.keys(metrics).forEach(key => {
          currentMetrics[key] += metrics[key];
        });
      });

      // Average the current metrics
      Object.keys(currentMetrics).forEach(key => {
        currentMetrics[key] = currentCount > 0 ? currentMetrics[key] / currentCount : 0;
      });

      // Calculate averages for past period
      const pastMetrics = { Technique: 0, Strength: 0, Flexibility: 0, Endurance: 0, Focus: 0, Teamwork: 0 };
      const pastCount = pastStudents?.length || 0;

      pastStudents?.forEach(student => {
        const metrics = mapSkillToMetric(student.skill_level);
        Object.keys(metrics).forEach(key => {
          pastMetrics[key] += metrics[key];
        });
      });

      // Average the past metrics
      Object.keys(pastMetrics).forEach(key => {
        pastMetrics[key] = pastCount > 0 ? pastMetrics[key] / pastCount : 0;
      });

      const skillMetrics = [
        { subject: 'Technique', A: Math.round(currentMetrics.Technique), B: Math.round(pastMetrics.Technique), fullMark: 100 },
        { subject: 'Strength', A: Math.round(currentMetrics.Strength), B: Math.round(pastMetrics.Strength), fullMark: 100 },
        { subject: 'Flexibility', A: Math.round(currentMetrics.Flexibility), B: Math.round(pastMetrics.Flexibility), fullMark: 100 },
        { subject: 'Endurance', A: Math.round(currentMetrics.Endurance), B: Math.round(pastMetrics.Endurance), fullMark: 100 },
        { subject: 'Focus', A: Math.round(currentMetrics.Focus), B: Math.round(pastMetrics.Focus), fullMark: 100 },
        { subject: 'Teamwork', A: Math.round(currentMetrics.Teamwork), B: Math.round(pastMetrics.Teamwork), fullMark: 100 },
      ];

      console.log('Calculated skill metrics:', {
        currentMetrics,
        pastMetrics,
        skillMetrics,
        currentCount,
        pastCount
      });

      return skillMetrics;
    },
    enabled: !!gymId,
    retry: 1,
  });

  const { data: milestoneData, isLoading: milestonesLoading, error: milestonesError } = useQuery({
    queryKey: ['milestoneProgress', gymId],
    queryFn: async () => {
      if (!gymId) {
        console.error('No gym ID available for milestone progress query');
        throw new Error('No gym ID available');
      }

      console.log('Querying milestone progress for gym:', gymId);
      
      const now = new Date();
      const currentMonth = formatYearMonth(now);
      const currentRange = getMonthRangeFromString(currentMonth);

      console.log('Milestone progress date range - Current month:', currentRange);

      // 1. Strength Program Completion: % of Advanced students in strength classes
      const { data: allStudents, error: studentsError } = await supabase
        .from('students')
        .select('id, skill_level')
        .eq('gym_id', gymId);

      if (studentsError) {
        console.error('Students query error:', studentsError);
        throw new Error(`Failed to fetch students: ${studentsError.message}`);
      }

      const advancedStudents = allStudents?.filter(s => s.skill_level?.toLowerCase() === 'advanced') || [];
      const strengthCompletion = allStudents?.length > 0 ? (advancedStudents.length / allStudents.length) * 100 : 0;

      console.log('Strength completion calculation:', {
        totalStudents: allStudents?.length,
        advancedStudents: advancedStudents.length,
        strengthCompletion
      });

      // 2. Flexibility Targets: % of students with high satisfaction ratings (proxy for improvement)
      const { data: allRatings, error: ratingsError } = await supabase
        .from('ratings')
        .select('satisfaction_rating')
        .eq('gym_id', gymId)
        .gte('created_at', currentRange.start)
        .lte('created_at', currentRange.end);

      if (ratingsError) {
        console.error('Ratings query error:', ratingsError);
        throw new Error(`Failed to fetch ratings: ${ratingsError.message}`);
      }

      const highSatisfactionRatings = allRatings?.filter(r => r.satisfaction_rating >= 4.0) || [];
      const flexibilityTargets = allRatings?.length > 0 ? (highSatisfactionRatings.length / allRatings.length) * 100 : 0;

      console.log('Flexibility targets calculation:', {
        totalRatings: allRatings?.length,
        highSatisfactionRatings: highSatisfactionRatings.length,
        flexibilityTargets
      });

      // 3. Advanced Techniques: % of enrollments in advanced-level classes
      const { data: allEnrollments, error: enrollmentsError } = await supabase
        .from('enrollments')
        .select('id, class_id, end_date')
        .eq('gym_id', gymId)
        .gte('created_at', currentRange.start)
        .lte('created_at', currentRange.end);

      if (enrollmentsError) {
        console.error('Enrollments query error:', enrollmentsError);
        throw new Error(`Failed to fetch enrollments: ${enrollmentsError.message}`);
      }

      const { data: advancedClasses, error: classesError } = await supabase
        .from('classes')
        .select('id')
        .eq('gym_id', gymId)
        .ilike('name', '%advanced%');

      if (classesError) {
        console.error('Classes query error:', classesError);
        throw new Error(`Failed to fetch classes: ${classesError.message}`);
      }

      const advancedClassIds = advancedClasses?.map(c => c.id) || [];
      const advancedEnrollments = allEnrollments?.filter(e => advancedClassIds.includes(e.class_id)) || [];
      const advancedTechniques = allEnrollments?.length > 0 ? (advancedEnrollments.length / allEnrollments.length) * 100 : 0;

      console.log('Advanced techniques calculation:', {
        totalEnrollments: allEnrollments?.length,
        advancedClassIds: advancedClassIds.length,
        advancedEnrollments: advancedEnrollments.length,
        advancedTechniques
      });

      // 4. Attendance Goals: % of enrollments with end_date indicating completion
      const completedEnrollments = allEnrollments?.filter(e => {
        // Consider enrollment complete if it has an end_date in the past
        return e.end_date && new Date(e.end_date) < now;
      }) || [];
      
      const attendanceGoals = allEnrollments?.length > 0 ? (completedEnrollments.length / allEnrollments.length) * 100 : 0;

      console.log('Attendance goals calculation:', {
        totalEnrollments: allEnrollments?.length,
        completedEnrollments: completedEnrollments.length,
        attendanceGoals
      });

      const milestones = {
        strengthCompletion: Math.round(strengthCompletion),
        flexibilityTargets: Math.round(flexibilityTargets),
        advancedTechniques: Math.round(advancedTechniques),
        attendanceGoals: Math.round(attendanceGoals)
      };

      console.log('Final milestone data:', milestones);
      return milestones;
    },
    enabled: !!gymId,
    retry: 1,
  });

  // Show error toasts when queries fail
  useEffect(() => {
    if (satisfactionError) {
      toast({
        title: "Error Loading Satisfaction Data",
        description: "Failed to load student satisfaction ratings. Please try again.",
        variant: "destructive",
      });
    }
  }, [satisfactionError]);

  useEffect(() => {
    if (instructorError) {
      toast({
        title: "Error Loading Instructor Rating Data",
        description: "Failed to load instructor ratings. Please try again.",
        variant: "destructive",
      });
    }
  }, [instructorError]);

  useEffect(() => {
    if (completionError) {
      toast({
        title: "Error Loading Completion Rate Data",
        description: "Failed to load class completion rate. Please try again.",
        variant: "destructive",
      });
    }
  }, [completionError]);

  useEffect(() => {
    if (progressError) {
      toast({
        title: "Error Loading Progress Data",
        description: "Failed to load student progress data. Please try again.",
        variant: "destructive",
      });
    }
  }, [progressError]);

  useEffect(() => {
    if (skillMetricsError) {
      toast({
        title: "Error Loading Skill Metrics",
        description: "Failed to load student skill metrics. Please try again.",
        variant: "destructive",
      });
    }
  }, [skillMetricsError]);

  useEffect(() => {
    if (milestonesError) {
      toast({
        title: "Error Loading Milestone Data",
        description: "Failed to load milestone progress data. Please try again.",
        variant: "destructive",
      });
    }
  }, [milestonesError]);

  const renderSatisfactionCard = () => {
    if (satisfactionLoading) {
      return (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Average Student Satisfaction</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Loading...</div>
            <p className="text-xs text-muted-foreground">Fetching satisfaction data...</p>
          </CardContent>
        </Card>
      );
    }

    if (satisfactionError) {
      return (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Average Student Satisfaction</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">Error</div>
            <p className="text-xs text-destructive">Failed to load satisfaction data</p>
          </CardContent>
        </Card>
      );
    }

    const { currentAvg, trend, currentCount } = satisfactionData || { currentAvg: 0, trend: 0, currentCount: 0 };
    
    const renderTrendIndicator = () => {
      if (Math.abs(trend) < 0.01) {
        return <span className="text-muted-foreground">No change vs last month</span>;
      }
      
      if (trend > 0) {
        return (
          <span className="text-green-600 flex items-center text-xs">
            <ArrowUp className="h-3 w-3 mr-1" />
            ↑ {trend.toFixed(1)} vs last month
          </span>
        );
      } else {
        return (
          <span className="text-destructive flex items-center text-xs">
            <ArrowDown className="h-3 w-3 mr-1" />
            ↓ {Math.abs(trend).toFixed(1)} vs last month
          </span>
        );
      }
    };

    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Average Student Satisfaction</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {currentCount > 0 ? `${currentAvg.toFixed(1)}/5.0` : 'No data'}
          </div>
          <p className="text-xs">
            {currentCount > 0 ? renderTrendIndicator() : 'No ratings this month'}
          </p>
        </CardContent>
      </Card>
    );
  };

  const renderInstructorRatingCard = () => {
    if (instructorLoading) {
      return (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Instructor Rating</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Loading...</div>
            <p className="text-xs text-muted-foreground">Fetching instructor rating data...</p>
          </CardContent>
        </Card>
      );
    }

    if (instructorError) {
      return (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Instructor Rating</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">Error</div>
            <p className="text-xs text-destructive">Failed to load instructor rating data</p>
          </CardContent>
        </Card>
      );
    }

    const { currentAvg, trend, currentCount } = instructorRatingData || { currentAvg: 0, trend: 0, currentCount: 0 };
    
    const renderTrendIndicator = () => {
      if (Math.abs(trend) < 0.01) {
        return <span className="text-muted-foreground">No change vs last month</span>;
      }
      
      if (trend > 0) {
        return (
          <span className="text-green-600 flex items-center text-xs">
            <ArrowUp className="h-3 w-3 mr-1" />
            ↑ {trend.toFixed(1)} vs last month
          </span>
        );
      } else {
        return (
          <span className="text-destructive flex items-center text-xs">
            <ArrowDown className="h-3 w-3 mr-1" />
            ↓ {Math.abs(trend).toFixed(1)} vs last month
          </span>
        );
      }
    };

    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Instructor Rating</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {currentCount > 0 ? `${currentAvg.toFixed(1)}/5.0` : 'No data'}
          </div>
          <p className="text-xs">
            {currentCount > 0 ? renderTrendIndicator() : 'No ratings this month'}
          </p>
        </CardContent>
      </Card>
    );
  };

  const renderCompletionRateCard = () => {
    if (completionLoading) {
      return (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Class Completion Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Loading...</div>
            <p className="text-xs text-muted-foreground">Fetching completion rate data...</p>
          </CardContent>
        </Card>
      );
    }

    if (completionError) {
      return (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Class Completion Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">Error</div>
            <p className="text-xs text-destructive">Failed to load completion rate data</p>
          </CardContent>
        </Card>
      );
    }

    const { currentRate, trend, currentTotal } = completionRateData || { currentRate: 0, trend: 0, currentTotal: 0 };
    
    const renderTrendIndicator = () => {
      if (Math.abs(trend) < 0.01) {
        return <span className="text-muted-foreground">No change vs last month</span>;
      }
      
      if (trend > 0) {
        return (
          <span className="text-green-600 flex items-center text-xs">
            <ArrowUp className="h-3 w-3 mr-1" />
            ↑ {trend.toFixed(1)}% vs last month
          </span>
        );
      } else {
        return (
          <span className="text-destructive flex items-center text-xs">
            <ArrowDown className="h-3 w-3 mr-1" />
            ↓ {Math.abs(trend).toFixed(1)}% vs last month
          </span>
        );
      }
    };

    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Class Completion Rate</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {currentTotal > 0 ? `${currentRate.toFixed(1)}%` : 'No data'}
          </div>
          <p className="text-xs">
            {currentTotal > 0 ? renderTrendIndicator() : 'No enrollments this month'}
          </p>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {renderSatisfactionCard()}
        {renderInstructorRatingCard()}
        {renderCompletionRateCard()}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Student Progress Level</CardTitle>
          <CardDescription>Student progression by skill level</CardDescription>
        </CardHeader>
        <CardContent>
          {progressLoading ? (
            <div className="h-80 flex items-center justify-center">
              <div className="text-center">
                <div className="text-lg font-medium">Loading progress data...</div>
                <p className="text-sm text-muted-foreground">Fetching student skill level data...</p>
              </div>
            </div>
          ) : progressError ? (
            <div className="h-80 flex items-center justify-center">
              <div className="text-center">
                <div className="text-lg font-medium text-destructive">Error loading data</div>
                <p className="text-sm text-destructive">Failed to load student progress data</p>
              </div>
            </div>
          ) : (
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={progressData || STUDENT_PROGRESS_DATA}
                  margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="beginners" name="Beginners" fill="#ffc658" />
                  <Bar dataKey="intermediate" name="Intermediate" fill="#82ca9d" />
                  <Bar dataKey="advanced" name="Advanced" fill="#8884d8" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
        <CardFooter className="flex justify-between text-sm text-muted-foreground">
          <span>Updated weekly</span>
          <span className="flex items-center">
            <FileChartLine className="mr-1 h-4 w-4" />
            Last updated: {progressData ? 'Today' : 'Yesterday'}
          </span>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Student Skill Metrics</CardTitle>
          <CardDescription>Current vs Target Skills</CardDescription>
        </CardHeader>
        <CardContent>
          {skillMetricsLoading ? (
            <div className="h-80 flex items-center justify-center">
              <div className="text-center">
                <div className="text-lg font-medium">Loading skill metrics...</div>
                <p className="text-sm text-muted-foreground">Fetching student skill data...</p>
              </div>
            </div>
          ) : skillMetricsError ? (
            <div className="h-80 flex items-center justify-center">
              <div className="text-center">
                <div className="text-lg font-medium text-destructive">Error loading data</div>
                <p className="text-sm text-destructive">Failed to load skill metrics data</p>
              </div>
            </div>
          ) : (
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="80%" data={skillMetricsData || SKILL_METRICS}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="subject" />
                  <PolarRadiusAxis domain={[0, 100]} />
                  <Radar name="Current Level" dataKey="A" stroke="#8884d8" fill="#8884d8" fillOpacity={0.6} />
                  <Radar name="3 Months Ago" dataKey="B" stroke="#82ca9d" fill="#82ca9d" fillOpacity={0.6} />
                  <Legend />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Milestone Progress</CardTitle>
          <CardDescription>Key performance indicators</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {milestonesLoading ? (
            <div className="text-center py-8">
              <div className="text-lg font-medium">Loading milestone data...</div>
              <p className="text-sm text-muted-foreground">Fetching performance indicators...</p>
            </div>
          ) : milestonesError ? (
            <div className="text-center py-8">
              <div className="text-lg font-medium text-destructive">Error loading data</div>
              <p className="text-sm text-destructive">Failed to load milestone progress data</p>
            </div>
          ) : (
            <>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium">Strength Program Completion</span>
                  <span className="text-sm font-medium">{milestoneData?.strengthCompletion || 0}%</span>
                </div>
                <Progress value={milestoneData?.strengthCompletion || 0} className="h-2" indicatorClassName="bg-blue-500" />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium">Flexibility Targets</span>
                  <span className="text-sm font-medium">{milestoneData?.flexibilityTargets || 0}%</span>
                </div>
                <Progress value={milestoneData?.flexibilityTargets || 0} className="h-2" indicatorClassName="bg-green-500" />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium">Advanced Techniques</span>
                  <span className="text-sm font-medium">{milestoneData?.advancedTechniques || 0}%</span>
                </div>
                <Progress value={milestoneData?.advancedTechniques || 0} className="h-2" indicatorClassName="bg-purple-500" />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium">Attendance Goals</span>
                  <span className="text-sm font-medium">{milestoneData?.attendanceGoals || 0}%</span>
                </div>
                <Progress value={milestoneData?.attendanceGoals || 0} className="h-2" indicatorClassName="bg-amber-500" />
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
