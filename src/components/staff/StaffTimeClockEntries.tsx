
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { useAuth } from '@/contexts/AuthContext';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TimeClockEntry } from '@/types/Attendance';

interface Staff {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: string;
}

export function StaffTimeClockEntries() {
  const { gymData } = useAuth();
  const [filterStaff, setFilterStaff] = useState<string>("all");
  
  const { data: timeClockEntries, isLoading: entriesLoading } = useQuery({
    queryKey: ['timeClockEntries', gymData?.id],
    queryFn: async () => {
      if (!gymData?.id) return [];
      
      const { data, error } = await supabase
        .from('time_clock_entries')
        .select('*')
        .eq('gym_id', gymData.id)
        .order('date', { ascending: false });
        
      if (error) {
        console.error("Error fetching time clock entries:", error);
        throw error;
      }
      
      return data as TimeClockEntry[];
    },
    enabled: !!gymData?.id
  });
  
  const { data: staff, isLoading: staffLoading } = useQuery({
    queryKey: ['staff', gymData?.id],
    queryFn: async () => {
      if (!gymData?.id) return [];
      
      const { data, error } = await supabase
        .from('staff')
        .select('id, first_name, last_name, email, role')
        .order('last_name');
        
      if (error) {
        console.error("Error fetching staff:", error);
        throw error;
      }
      
      return data as Staff[];
    },
    enabled: !!gymData?.id
  });
  
  // Group time clock entries by staff member
  const entriesByStaff = timeClockEntries?.reduce((acc, entry) => {
    if (!acc[entry.staff_id]) {
      acc[entry.staff_id] = [];
    }
    
    acc[entry.staff_id].push(entry);
    return acc;
  }, {} as Record<string, TimeClockEntry[]>);
  
  // Filter entries by selected staff member
  const filteredStaffIds = filterStaff === "all" 
    ? Object.keys(entriesByStaff || {})
    : [filterStaff];
    
  // Get staff name by staff ID
  const getStaffName = (staffId: string) => {
    const staffMember = staff?.find(s => s.id === staffId);
    return staffMember 
      ? `${staffMember.first_name} ${staffMember.last_name}`
      : "Unknown Staff";
  };
  
  // Get status badge color
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-green-500 hover:bg-green-600">Active</Badge>;
      case 'completed':
        return <Badge className="bg-blue-500 hover:bg-blue-600">Completed</Badge>;
      case 'modified':
        return <Badge className="bg-amber-500 hover:bg-amber-600">Modified</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };
  
  if (entriesLoading || staffLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Time Clock Entries</CardTitle>
          <CardDescription>Loading entries...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        </CardContent>
      </Card>
    );
  }
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Time Clock Entries</CardTitle>
        <CardDescription>
          View staff clock-in and clock-out records
        </CardDescription>
        
        <div className="mt-4 max-w-xs">
          <Select
            value={filterStaff}
            onValueChange={(value) => setFilterStaff(value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Filter by staff member" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Staff Members</SelectItem>
              {staff?.map(s => (
                <SelectItem key={s.id} value={s.id}>
                  {s.first_name} {s.last_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      
      <CardContent>
        {filteredStaffIds.length > 0 ? (
          <div className="space-y-8">
            {filteredStaffIds.map(staffId => (
              <div key={staffId} className="space-y-4">
                <div className="border-b pb-2">
                  <h3 className="text-lg font-semibold">{getStaffName(staffId)}</h3>
                </div>
                
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Clock In</TableHead>
                      <TableHead>Clock Out</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Notes</TableHead>
                      <TableHead>Location</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {entriesByStaff?.[staffId]?.map(entry => (
                      <TableRow key={entry.id}>
                        <TableCell>{format(new Date(entry.date), 'MMM d, yyyy')}</TableCell>
                        <TableCell>{format(new Date(entry.clock_in), 'h:mm a')}</TableCell>
                        <TableCell>
                          {entry.clock_out 
                            ? format(new Date(entry.clock_out), 'h:mm a')
                            : '—'}
                        </TableCell>
                        <TableCell>{getStatusBadge(entry.status)}</TableCell>
                        <TableCell className="max-w-[200px] truncate">
                          {entry.notes || '—'}
                        </TableCell>
                        <TableCell>
                          {entry.location_in 
                            ? <span title={`In: ${entry.location_in.lat}, ${entry.location_in.lng}${entry.location_out ? `\nOut: ${entry.location_out.lat}, ${entry.location_out.lng}` : ''}`}>
                                View Location
                              </span>
                            : '—'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center p-8 text-muted-foreground">
            No time clock entries found.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
