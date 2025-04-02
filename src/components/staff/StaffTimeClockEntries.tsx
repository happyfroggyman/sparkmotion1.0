
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useAuth } from '@/contexts/AuthContext';

type TimeClockEntry = {
  id: string;
  staff_id: string;
  clock_in: string;
  clock_out: string | null;
  date: string;
  status: 'active' | 'completed' | 'modified';
  notes: string | null;
  location_in: { lat: number; lng: number } | null;
  location_out: { lat: number; lng: number } | null;
  created_at: string | null;
};

type StaffMember = {
  id: string;
  first_name: string;
  last_name: string;
};

export function StaffTimeClockEntries() {
  const { profile } = useAuth();

  // Fetch time clock entries for the gym
  const { data: timeClockEntries, isLoading: entriesLoading } = useQuery({
    queryKey: ['time_clock_entries', profile?.gym_id],
    queryFn: async (): Promise<TimeClockEntry[]> => {
      if (!profile?.gym_id) {
        throw new Error('Gym ID not found');
      }

      const { data, error } = await supabase
        .from('time_clock_entries')
        .select('*')
        .eq('gym_id', profile.gym_id)
        .order('date', { ascending: false });

      if (error) {
        console.error('Error fetching time clock entries:', error);
        throw error;
      }

      return data as TimeClockEntry[];
    },
    enabled: !!profile?.gym_id,
  });

  // Fetch staff members for the gym
  const { data: staffMembers, isLoading: staffLoading } = useQuery({
    queryKey: ['staff_members', profile?.gym_id],
    queryFn: async (): Promise<StaffMember[]> => {
      if (!profile?.gym_id) {
        throw new Error('Gym ID not found');
      }

      const { data, error } = await supabase
        .from('staff')
        .select('id, first_name, last_name');

      if (error) {
        console.error('Error fetching staff members:', error);
        throw error;
      }

      return data as StaffMember[];
    },
    enabled: !!profile?.gym_id,
  });

  // Group time clock entries by staff_id
  const groupedEntries = timeClockEntries?.reduce((acc, entry) => {
    const staffId = entry.staff_id;
    if (!acc[staffId]) {
      acc[staffId] = [];
    }
    acc[staffId].push(entry);
    return acc;
  }, {} as Record<string, TimeClockEntry[]>);

  const formatLocation = (location: { lat: number; lng: number } | null) => {
    if (!location) return '-';
    return `${location.lat.toFixed(6)}, ${location.lng.toFixed(6)}`;
  };

  return (
    <div className="space-y-6">
      {entriesLoading || staffLoading ? (
        <div className="flex items-center justify-center p-8">
          <p>Loading time clock entries...</p>
        </div>
      ) : !groupedEntries || Object.keys(groupedEntries).length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">No time clock entries found.</p>
          </CardContent>
        </Card>
      ) : (
        Object.entries(groupedEntries).map(([staffId, entries]) => {
          const staff = staffMembers?.find(s => s.id === staffId);
          const staffName = staff ? `${staff.first_name} ${staff.last_name}` : 'Unknown Staff';

          return (
            <Card key={staffId} className="overflow-hidden">
              <CardHeader className="bg-muted/50">
                <CardTitle>{staffName}</CardTitle>
                <CardDescription>
                  {entries.length} time clock {entries.length === 1 ? 'entry' : 'entries'}
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <ScrollArea className="max-h-[400px]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Clock In</TableHead>
                        <TableHead>Clock Out</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Notes</TableHead>
                        <TableHead>Location In</TableHead>
                        <TableHead>Location Out</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {entries.map(entry => (
                        <TableRow key={entry.id}>
                          <TableCell>{format(new Date(entry.date), 'MMM d, yyyy')}</TableCell>
                          <TableCell>{format(new Date(entry.clock_in), 'h:mm a')}</TableCell>
                          <TableCell>
                            {entry.clock_out ? format(new Date(entry.clock_out), 'h:mm a') : '-'}
                          </TableCell>
                          <TableCell>
                            <span className={`capitalize ${
                              entry.status === 'completed' ? 'text-green-600' : 
                              entry.status === 'active' ? 'text-blue-600' : 'text-amber-600'
                            }`}>
                              {entry.status}
                            </span>
                          </TableCell>
                          <TableCell>{entry.notes || '-'}</TableCell>
                          <TableCell>{formatLocation(entry.location_in)}</TableCell>
                          <TableCell>{formatLocation(entry.location_out)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </CardContent>
            </Card>
          );
        })
      )}
    </div>
  );
}
