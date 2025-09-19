import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { ParentDetailsDialog } from './ParentDetailsDialog';
import { getAvatarUrlWithFallback } from '@/utils/avatarUtils';

interface Parent {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone_number?: string;
  avatar_url?: string;
  created_at: string;
  children_count?: number;
}

interface ParentListProps {
  gymId: string;
}

export function ParentList({ gymId }: ParentListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedParent, setSelectedParent] = useState<Parent | null>(null);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const { toast } = useToast();

  // Fetch parents from Supabase using gym_id
  const { data: parents, isLoading, error } = useQuery({
    queryKey: ['parents', gymId],
    queryFn: async () => {
      if (!gymId) {
        throw new Error('No gym ID provided');
      }
      
      const { data, error } = await supabase
        .from('users')
        .select(`
          id,
          first_name,
          last_name,
          email,
          phone_number,
          avatar_url,
          created_at
        `)
        .eq('gym_id', gymId)
        .eq('role', 'parent')
        .order('last_name', { ascending: true });

      if (error) {
        console.error('Error loading parents:', error);
        toast({
          title: 'Error loading parents',
          description: error.message,
          variant: 'destructive',
        });
        throw error;
      }

      // Get children count for each parent
      const parentsWithChildrenCount = await Promise.all(
        (data || []).map(async (parent) => {
          const { count } = await supabase
            .from('students')
            .select('*', { count: 'exact', head: true })
            .eq('parent_id', parent.id)
            .eq('gym_id', gymId);

          return {
            ...parent,
            children_count: count || 0
          } as Parent;
        })
      );
      
      return parentsWithChildrenCount || [];
    },
    enabled: !!gymId,
    refetchOnWindowFocus: false,
  });

  // Handle search input change
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  // Filter parents based on search term
  const filteredParents = parents ? parents.filter(parent => {
    if (!searchTerm.trim()) return true;
    
    const searchLower = searchTerm.toLowerCase();
    
    return (
      parent.first_name?.toLowerCase().includes(searchLower) ||
      parent.last_name?.toLowerCase().includes(searchLower) ||
      parent.email?.toLowerCase().includes(searchLower)
    );
  }) : [];

  // Function to get initials from name
  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`.toUpperCase();
  };

  // Format date for display
  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString();
  };

  // Handle parent click to view details
  const handleParentClick = (parent: Parent) => {
    setSelectedParent(parent);
    setIsDetailsDialogOpen(true);
  };

  // For the empty state when no parents exist yet
  if (!isLoading && filteredParents.length === 0 && !searchTerm) {
    return (
      <>
        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative">
            <Input
            placeholder="Search parents by name or email..."
              value={searchTerm}
              onChange={handleSearchChange}
              className="pl-10"
            />
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          </div>
        </div>
        
        <Card>
          <CardHeader>
            <CardTitle>Parent Directory</CardTitle>
            <CardDescription>
              No parents have registered yet
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center py-10">
            <div className="text-center space-y-3">
              <p className="text-muted-foreground">
                Parents will appear here when they sign up or are registered with students
              </p>
            </div>
          </CardContent>
        </Card>
      </>
    );
  }

  return (
    <>
      {/* Search Bar */}
      <div className="mb-6">
        <div className="relative">
          <Input
            placeholder="Search parents by name or email..."
            value={searchTerm}
            onChange={handleSearchChange}
            className="pl-10"
          />
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Parent Directory</CardTitle>
          <CardDescription>
            {filteredParents.length} {filteredParents.length === 1 ? 'parent' : 'parents'} 
            {searchTerm && ` matching "${searchTerm}"`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Parent</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Children</TableHead>
                <TableHead>Joined</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-10">
                    Loading parents...
                  </TableCell>
                </TableRow>
              ) : (
                filteredParents.map((parent) => (
                  <TableRow 
                    key={parent.id} 
                    className="cursor-pointer hover:bg-muted/60"
                    onClick={() => handleParentClick(parent)}
                  >
                    <TableCell className="font-medium">
                      <div className="flex items-center space-x-3">
                        <Avatar>
                          <AvatarImage 
                            src={getAvatarUrlWithFallback(parent.avatar_url, `${parent.first_name} ${parent.last_name}`)} 
                            alt={`${parent.first_name} ${parent.last_name}`} 
                          />
                          <AvatarFallback>
                            {getInitials(parent.first_name, parent.last_name)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-medium">{parent.first_name} {parent.last_name}</div>
                          <div className="text-sm text-muted-foreground">Parent</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">{parent.email}</div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {parent.children_count} {parent.children_count === 1 ? 'child' : 'children'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {formatDate(parent.created_at)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <ParentDetailsDialog
        parent={selectedParent}
        isOpen={isDetailsDialogOpen}
        onClose={() => setIsDetailsDialogOpen(false)}
        gymId={gymId}
      />
    </>
  );
}