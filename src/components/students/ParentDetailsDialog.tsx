import React from "react";
import { useQuery } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from '@/integrations/supabase/client';
import { getAvatarUrlWithFallback } from '@/utils/avatarUtils';

interface Parent {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  avatar_url?: string;
  created_at: string;
  children_count?: number;
}

interface Child {
  id: string;
  first_name: string;
  last_name: string;
  date_of_birth?: string;
  gender?: string;
  skill_level?: string;
  avatar_url?: string;
}

interface ParentDetailsDialogProps {
  parent: Parent | null;
  isOpen: boolean;
  onClose: () => void;
  gymId: string;
}

export function ParentDetailsDialog({ parent, isOpen, onClose, gymId }: ParentDetailsDialogProps) {
  // Fetch children for the selected parent
  const { data: children } = useQuery({
    queryKey: ['parent-children', parent?.id, gymId],
    queryFn: async () => {
      if (!parent?.id || !gymId) return [];
      
      const { data, error } = await supabase
        .from('students')
        .select('id, first_name, last_name, date_of_birth, gender, skill_level, avatar_url')
        .eq('parent_id', parent.id)
        .eq('gym_id', gymId)
        .order('first_name', { ascending: true });

      if (error) {
        console.error('Error loading children:', error);
        return [];
      }
      
      return data || [];
    },
    enabled: !!parent?.id && !!gymId && isOpen,
  });

  if (!parent) return null;

  // Format date for display
  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString();
  };

  // Get parent initials for avatar fallback
  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`.toUpperCase();
  };

  // Calculate age from date of birth
  const calculateAge = (dateOfBirth?: string): string => {
    if (!dateOfBirth) return 'N/A';
    
    const dob = new Date(dateOfBirth);
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
      age--;
    }
    
    return `${age} years`;
  };

  // Get skill level badge
  const getSkillLevelBadge = (level?: string) => {
    if (!level) return null;
    
    switch (level.toLowerCase()) {
      case 'beginner':
        return <Badge variant="secondary">Beginner</Badge>;
      case 'intermediate':
        return <Badge className="bg-yellow-500">Intermediate</Badge>;
      case 'advanced':
        return <Badge className="bg-purple-500">Advanced</Badge>;
      default:
        return <Badge variant="outline">{level}</Badge>;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[700px]">
        <DialogHeader>
          <DialogTitle className="text-xl">{parent.first_name} {parent.last_name}</DialogTitle>
          <DialogDescription>Parent details and enrolled children</DialogDescription>
        </DialogHeader>
        
        <ScrollArea className="h-[70vh] pr-4">
          <div className="space-y-6">
            {/* Parent Information */}
            <div>
              <h3 className="font-medium text-lg mb-3">Parent Information</h3>
              <div className="flex items-start mb-4">
                <Avatar className="h-16 w-16 mr-4">
                  <AvatarImage 
                    src={getAvatarUrlWithFallback(parent.avatar_url, `${parent.first_name} ${parent.last_name}`)} 
                    alt={`${parent.first_name} ${parent.last_name}`} 
                  />
                  <AvatarFallback>
                    {getInitials(parent.first_name, parent.last_name)}
                  </AvatarFallback>
                </Avatar>
                
                <div className="flex-1">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Email</p>
                      <p>{parent.email}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Role</p>
                      <p>Parent</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Joined</p>
                      <p>{formatDate(parent.created_at)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Children Enrolled</p>
                      <p>
                        <Badge variant="secondary">
                          {children?.length || 0} {children?.length === 1 ? 'child' : 'children'}
                        </Badge>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Children Information */}
            <div>
              <h3 className="font-medium text-lg mb-3">Enrolled Children</h3>
              {children && children.length > 0 ? (
                <div className="space-y-3">
                  {children.map((child: Child) => (
                    <Card key={child.id}>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base flex items-center space-x-3">
                          <Avatar className="h-10 w-10">
                            <AvatarImage 
                              src={getAvatarUrlWithFallback(child.avatar_url, `${child.first_name} ${child.last_name}`)} 
                              alt={`${child.first_name} ${child.last_name}`} 
                            />
                            <AvatarFallback>
                              {getInitials(child.first_name, child.last_name)}
                            </AvatarFallback>
                          </Avatar>
                          <span>{child.first_name} {child.last_name}</span>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <p className="text-muted-foreground">Age</p>
                            <p>{calculateAge(child.date_of_birth)}</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Gender</p>
                            <p>{child.gender || 'Not specified'}</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Skill Level</p>
                            <p>{getSkillLevelBadge(child.skill_level) || 'Not set'}</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Date of Birth</p>
                            <p>{child.date_of_birth ? formatDate(child.date_of_birth) : 'Not provided'}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <Card>
                  <CardContent className="py-8 text-center">
                    <p className="text-muted-foreground">No children enrolled yet</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}