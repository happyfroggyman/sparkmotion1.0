
import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';

interface Announcement {
  id: string;
  title: string;
  content: string;
  publish_date: string;
  created_at: string;
  is_active: boolean;
}

export function ParentAnnouncements() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile?.gym_id) return;
    
    const fetchAnnouncements = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('announcements')
          .select('*')
          .eq('gym_id', profile.gym_id)
          .eq('is_active', true)
          .order('publish_date', { ascending: false });
          
        if (error) throw error;
        setAnnouncements(data || []);
      } catch (error: any) {
        console.error('Error fetching announcements:', error.message);
        toast({
          title: "Error",
          description: "Failed to load announcements. Please try again.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };
    
    fetchAnnouncements();
  }, [profile?.gym_id, toast]);

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold tracking-tight">Announcements & News</h2>
      
      {loading ? (
        <div className="flex justify-center py-10">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
        </div>
      ) : announcements.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-10">
            <p className="text-muted-foreground">No announcements available at the moment.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {announcements.map((announcement) => (
            <Card key={announcement.id} className="overflow-hidden">
              <CardHeader className="pb-3">
                <CardTitle>{announcement.title}</CardTitle>
              </CardHeader>
              
              <CardContent>
                <p className="whitespace-pre-wrap">{announcement.content}</p>
              </CardContent>
              
              <CardFooter className="border-t bg-muted/50 pt-3 text-sm text-muted-foreground">
                Published on {format(new Date(announcement.publish_date), 'MMMM d, yyyy')}
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
