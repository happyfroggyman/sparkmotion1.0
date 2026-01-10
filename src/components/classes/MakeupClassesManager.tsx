import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import {
  Settings,
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  User,
  CalendarPlus,
} from 'lucide-react';
import { format, isPast } from 'date-fns';
import { MakeupSettings } from './MakeupSettings';
import { ScheduleMakeupDialog } from './ScheduleMakeupDialog';

interface MakeupClass {
  id: string;
  gym_id: string;
  student_id: string;
  original_class_id: string;
  original_date: string;
  makeup_class_id: string | null;
  makeup_date: string | null;
  status: 'available' | 'scheduled' | 'completed' | 'expired' | 'cancelled';
  notes: string | null;
  expires_at: string | null;
  created_at: string;
  students?: {
    first_name: string;
    last_name: string;
    avatar_url: string | null;
  };
  original_class?: {
    name: string;
  };
  makeup_class?: {
    name: string;
  };
}

export function MakeupClassesManager() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false);
  const [selectedMakeup, setSelectedMakeup] = useState<MakeupClass | null>(null);
  const [activeTab, setActiveTab] = useState('available');

  const { profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const gymId = profile?.gym_id;

  // Fetch gym settings
  const { data: gymSettings } = useQuery({
    queryKey: ['gym-makeup-settings', gymId],
    queryFn: async () => {
      if (!gymId) return null;
      const { data, error } = await supabase
        .from('gyms')
        .select('makeup_system_enabled, makeup_expiration_days, max_makeups_per_month')
        .eq('id', gymId)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!gymId
  });

  // Fetch makeup classes
  const { data: makeupClasses, isLoading } = useQuery({
    queryKey: ['makeup-classes', gymId],
    queryFn: async () => {
      if (!gymId) return [];
      const { data, error } = await supabase
        .from('makeup_classes')
        .select(`
          *,
          students (first_name, last_name, avatar_url),
          original_class:classes!makeup_classes_original_class_id_fkey (name),
          makeup_class:classes!makeup_classes_makeup_class_id_fkey (name)
        `)
        .eq('gym_id', gymId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as MakeupClass[];
    },
    enabled: !!gymId && !!gymSettings?.makeup_system_enabled
  });

  // Mark makeup as completed
  const completeMakeupMutation = useMutation({
    mutationFn: async (makeupId: string) => {
      const { error } = await supabase
        .from('makeup_classes')
        .update({ status: 'completed', used_at: new Date().toISOString() })
        .eq('id', makeupId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['makeup-classes'] });
      toast({ title: 'Makeup completed', description: 'The makeup class has been marked as completed.' });
    },
  });

  // Cancel makeup
  const cancelMakeupMutation = useMutation({
    mutationFn: async (makeupId: string) => {
      const { error } = await supabase
        .from('makeup_classes')
        .update({ status: 'cancelled' })
        .eq('id', makeupId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['makeup-classes'] });
      toast({ title: 'Makeup cancelled', description: 'The makeup has been cancelled.' });
    },
  });

  const getStudentInitials = (firstName: string, lastName: string): string => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'available':
        return <Badge className="bg-blue-500/10 text-blue-600 border-blue-200">Available</Badge>;
      case 'scheduled':
        return <Badge className="bg-yellow-500/10 text-yellow-600 border-yellow-200">Scheduled</Badge>;
      case 'completed':
        return <Badge className="bg-green-500/10 text-green-600 border-green-200">Completed</Badge>;
      case 'expired':
        return <Badge variant="secondary">Expired</Badge>;
      case 'cancelled':
        return <Badge variant="outline">Cancelled</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const filterMakeups = (status: string) => {
    if (!makeupClasses) return [];
    if (status === 'available') {
      return makeupClasses.filter(m => m.status === 'available');
    }
    if (status === 'scheduled') {
      return makeupClasses.filter(m => m.status === 'scheduled');
    }
    return makeupClasses.filter(m => ['completed', 'expired', 'cancelled'].includes(m.status));
  };

  const handleScheduleClick = (makeup: MakeupClass) => {
    setSelectedMakeup(makeup);
    setScheduleDialogOpen(true);
  };

  if (!gymSettings?.makeup_system_enabled) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <AlertCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
          <h3 className="text-lg font-medium mb-2">Makeup System Disabled</h3>
          <p className="text-muted-foreground mb-4">
            Enable the makeup class system to allow students to make up missed classes.
          </p>
          <Button onClick={() => setSettingsOpen(true)}>
            <Settings className="h-4 w-4 mr-2" />
            Configure Makeup Settings
          </Button>
          <MakeupSettings open={settingsOpen} onOpenChange={setSettingsOpen} />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium">Makeup Classes</h3>
        <Button variant="outline" size="sm" onClick={() => setSettingsOpen(true)}>
          <Settings className="h-4 w-4 mr-2" />
          Settings
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="available">
            Available ({filterMakeups('available').length})
          </TabsTrigger>
          <TabsTrigger value="scheduled">
            Scheduled ({filterMakeups('scheduled').length})
          </TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="available" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <CalendarPlus className="h-4 w-4" />
                Available Makeup Credits
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map(i => <Skeleton key={i} className="h-20 w-full" />)}
                </div>
              ) : filterMakeups('available').length > 0 ? (
                <ScrollArea className="h-[400px]">
                  <div className="space-y-3">
                    {filterMakeups('available').map((makeup) => (
                      <div key={makeup.id} className="p-4 border rounded-lg space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <Avatar className="h-10 w-10">
                              {makeup.students?.avatar_url ? (
                                <AvatarImage src={makeup.students.avatar_url} />
                              ) : (
                                <AvatarFallback>
                                  {makeup.students ? getStudentInitials(makeup.students.first_name, makeup.students.last_name) : '?'}
                                </AvatarFallback>
                              )}
                            </Avatar>
                            <div>
                              <div className="font-medium">
                                {makeup.students?.first_name} {makeup.students?.last_name}
                              </div>
                              <div className="text-sm text-muted-foreground">
                                Missed: {makeup.original_class?.name || 'Unknown'} on {format(new Date(makeup.original_date), 'MMM d, yyyy')}
                              </div>
                            </div>
                          </div>
                          {getStatusBadge(makeup.status)}
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Clock className="h-4 w-4" />
                            {makeup.expires_at ? (
                              <span>
                                Expires: {format(new Date(makeup.expires_at), 'MMM d, yyyy')}
                                {isPast(new Date(makeup.expires_at)) && (
                                  <Badge variant="destructive" className="ml-2 text-xs">Expired</Badge>
                                )}
                              </span>
                            ) : (
                              <span>No expiration</span>
                            )}
                          </div>
                          <Button size="sm" onClick={() => handleScheduleClick(makeup)}>
                            <Calendar className="h-4 w-4 mr-2" />
                            Schedule Makeup
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <CheckCircle2 className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No available makeup credits</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="scheduled" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Scheduled Makeups
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-3">
                  {[1, 2].map(i => <Skeleton key={i} className="h-20 w-full" />)}
                </div>
              ) : filterMakeups('scheduled').length > 0 ? (
                <ScrollArea className="h-[400px]">
                  <div className="space-y-3">
                    {filterMakeups('scheduled').map((makeup) => (
                      <div key={makeup.id} className="p-4 border rounded-lg space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <Avatar className="h-10 w-10">
                              {makeup.students?.avatar_url ? (
                                <AvatarImage src={makeup.students.avatar_url} />
                              ) : (
                                <AvatarFallback>
                                  {makeup.students ? getStudentInitials(makeup.students.first_name, makeup.students.last_name) : '?'}
                                </AvatarFallback>
                              )}
                            </Avatar>
                            <div>
                              <div className="font-medium">
                                {makeup.students?.first_name} {makeup.students?.last_name}
                              </div>
                              <div className="text-sm text-muted-foreground">
                                Makeup: {makeup.makeup_class?.name || 'Unknown'} on {makeup.makeup_date ? format(new Date(makeup.makeup_date), 'MMM d, yyyy') : 'TBD'}
                              </div>
                            </div>
                          </div>
                          {getStatusBadge(makeup.status)}
                        </div>
                        <div className="flex items-center gap-2">
                          <Button size="sm" variant="outline" onClick={() => completeMakeupMutation.mutate(makeup.id)}>
                            <CheckCircle2 className="h-4 w-4 mr-2" />
                            Mark Completed
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => cancelMakeupMutation.mutate(makeup.id)}>
                            <XCircle className="h-4 w-4 mr-2" />
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Calendar className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No scheduled makeups</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Makeup History
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-3">
                  {[1, 2].map(i => <Skeleton key={i} className="h-16 w-full" />)}
                </div>
              ) : filterMakeups('history').length > 0 ? (
                <ScrollArea className="h-[400px]">
                  <div className="space-y-2">
                    {filterMakeups('history').map((makeup) => (
                      <div key={makeup.id} className="p-3 border rounded-lg flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            {makeup.students?.avatar_url ? (
                              <AvatarImage src={makeup.students.avatar_url} />
                            ) : (
                              <AvatarFallback className="text-xs">
                                {makeup.students ? getStudentInitials(makeup.students.first_name, makeup.students.last_name) : '?'}
                              </AvatarFallback>
                            )}
                          </Avatar>
                          <div>
                            <div className="text-sm font-medium">
                              {makeup.students?.first_name} {makeup.students?.last_name}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {makeup.original_class?.name} → {makeup.makeup_class?.name || 'N/A'}
                            </div>
                          </div>
                        </div>
                        {getStatusBadge(makeup.status)}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <User className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No makeup history</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <MakeupSettings open={settingsOpen} onOpenChange={setSettingsOpen} />
      <ScheduleMakeupDialog 
        open={scheduleDialogOpen} 
        onOpenChange={setScheduleDialogOpen} 
        makeupCredit={selectedMakeup}
      />
    </div>
  );
}
