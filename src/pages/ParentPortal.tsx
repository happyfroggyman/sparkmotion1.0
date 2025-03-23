
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Calendar, Star, User, ClipboardList } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';

const ParentPortal = () => {
  const [activeTab, setActiveTab] = useState("overview");
  const { user } = useAuth();

  // Fetch student data
  const { data: students, isLoading: studentsLoading } = useQuery({
    queryKey: ['parent-portal-students', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('students')
        .select('*')
        .order('last_name', { ascending: true })
        .limit(5);

      if (error) {
        console.error('Error fetching students:', error);
        throw error;
      }
      
      return data || [];
    },
    enabled: !!user,
  });

  // Mock upcoming classes data
  const upcomingClasses = [
    { id: 1, title: 'Gymnastics Class', date: '2023-08-10', time: '15:00-16:30', instructor: 'Sarah Johnson' },
    { id: 2, title: 'Dance Workshop', date: '2023-08-12', time: '10:00-11:30', instructor: 'Mike Peterson' },
    { id: 3, title: 'Strength Training', date: '2023-08-15', time: '14:00-15:00', instructor: 'David Miller' },
  ];

  // Mock progress data
  const progressData = [
    { skill: 'Flexibility', level: 75, milestone: 'Intermediate' },
    { skill: 'Strength', level: 60, milestone: 'Beginner' },
    { skill: 'Balance', level: 85, milestone: 'Advanced' },
  ];

  return (
    <DashboardLayout>
      <div className="container py-6 space-y-6">
        <div className="flex flex-col gap-2">
          <h1>Parent Portal</h1>
          <p className="text-muted-foreground">
            View your child's schedules, progress, and information
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid grid-cols-4 w-full">
            <TabsTrigger value="overview" className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4" />
              <span>Overview</span>
            </TabsTrigger>
            <TabsTrigger value="schedule" className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              <span>Schedule</span>
            </TabsTrigger>
            <TabsTrigger value="progress" className="flex items-center gap-2">
              <Star className="h-4 w-4" />
              <span>Progress</span>
            </TabsTrigger>
            <TabsTrigger value="info" className="flex items-center gap-2">
              <User className="h-4 w-4" />
              <span>Student Info</span>
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab Content */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Upcoming Classes</CardTitle>
                  <CardDescription>Next scheduled classes</CardDescription>
                </CardHeader>
                <CardContent>
                  {upcomingClasses.slice(0, 2).map((cls) => (
                    <div key={cls.id} className="mb-4 p-3 border rounded-lg">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-medium">{cls.title}</h4>
                          <p className="text-sm text-muted-foreground">{cls.date} • {cls.time}</p>
                        </div>
                        <Badge>{cls.instructor}</Badge>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Skill Progress</CardTitle>
                  <CardDescription>Recent skill improvements</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {progressData.map((skill, index) => (
                    <div key={index} className="space-y-1">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">{skill.skill}</span>
                        <span className="text-xs py-1 px-2 rounded-full bg-primary/10 text-primary">
                          {skill.milestone}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Progress value={skill.level} className="h-2" />
                        <span className="text-xs font-medium">{skill.level}%</span>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Schedule Tab Content */}
          <TabsContent value="schedule" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Class Schedule</CardTitle>
                <CardDescription>Upcoming classes for your child</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {upcomingClasses.map((cls) => (
                    <div key={cls.id} className="p-4 border rounded-lg">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-medium">{cls.title}</h4>
                          <p className="text-sm text-muted-foreground">{cls.date} • {cls.time}</p>
                        </div>
                        <Badge>{cls.instructor}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Progress Tab Content */}
          <TabsContent value="progress" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Skill Development</CardTitle>
                <CardDescription>Track progress across different skill categories</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {progressData.map((skill, index) => (
                    <div key={index} className="space-y-2">
                      <div className="flex justify-between items-center">
                        <h4 className="font-medium">{skill.skill}</h4>
                        <Badge variant={skill.level > 70 ? "default" : "outline"}>
                          {skill.milestone}
                        </Badge>
                      </div>
                      <Progress value={skill.level} className="h-3" />
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Current Level: {skill.level}%</span>
                        <span className="text-green-600">+15% last month</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Student Info Tab Content */}
          <TabsContent value="info" className="space-y-6">
            {studentsLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-32 w-full" />
              </div>
            ) : (
              <div className="space-y-6">
                {students && students.length > 0 ? (
                  students.map((student) => (
                    <Card key={student.id}>
                      <CardHeader className="flex flex-row items-center gap-4 pb-2">
                        <Avatar className="h-12 w-12">
                          <AvatarImage src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${student.first_name}`} alt={student.first_name} />
                          <AvatarFallback>{student.first_name[0]}{student.last_name[0]}</AvatarFallback>
                        </Avatar>
                        <div>
                          <CardTitle>{student.first_name} {student.last_name}</CardTitle>
                          <CardDescription>Student Information</CardDescription>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <h4 className="text-sm font-medium mb-2">Personal Information</h4>
                            <div className="space-y-2">
                              <div className="flex justify-between">
                                <span className="text-sm text-muted-foreground">Date of Birth:</span>
                                <span className="text-sm">{student.date_of_birth || 'Not provided'}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-sm text-muted-foreground">Gender:</span>
                                <span className="text-sm">{student.gender || 'Not provided'}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-sm text-muted-foreground">Skill Level:</span>
                                <span className="text-sm">{student.skill_level || 'Not provided'}</span>
                              </div>
                            </div>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium mb-2">Contact Information</h4>
                            <div className="space-y-2">
                              <div className="flex justify-between">
                                <span className="text-sm text-muted-foreground">Email:</span>
                                <span className="text-sm">{student.email || 'Not provided'}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-sm text-muted-foreground">Phone:</span>
                                <span className="text-sm">{student.phone || 'Not provided'}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-sm text-muted-foreground">Address:</span>
                                <span className="text-sm">{student.address ? `${student.address}, ${student.city}, ${student.state} ${student.zip}` : 'Not provided'}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                        {student.medical_info && (
                          <div className="mt-4 p-3 border rounded-lg bg-yellow-50">
                            <h4 className="text-sm font-medium mb-1">Medical Information</h4>
                            <p className="text-sm">{student.medical_info}</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))
                ) : (
                  <Card>
                    <CardHeader>
                      <CardTitle>No Students Found</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p>No student information is available. Please contact your instructor for assistance.</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default ParentPortal;
