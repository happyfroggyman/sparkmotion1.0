import React, { useState } from "react";
import { useQuery } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from '@/integrations/supabase/client';
import { getAvatarUrlWithFallback, getInitials } from '@/utils/avatarUtils';
import { StudentDetailsDialog } from './StudentDetailsDialog';
import { Student } from '@/types/supabase';
import { ParentCreditDisplay } from '@/components/parent-portal/ParentCreditDisplay';

interface Parent {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone_number?: string;
  avatar_url?: string;
  created_at: string;
  children_count?: number;
  address?: string;
  city?: string;
  state?: string;
  zip?: string;
}

// Using Student type directly since StudentDetailsDialog expects it

interface ParentDetailsDialogProps {
  parent: Parent | null;
  isOpen: boolean;
  onClose: () => void;
  gymId: string;
}

export function ParentDetailsDialog({ parent, isOpen, onClose, gymId }: ParentDetailsDialogProps) {
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [isStudentDialogOpen, setIsStudentDialogOpen] = useState(false);

  // Fetch children and parent details (including address from first child)
  const { data: parentDetails } = useQuery({
    queryKey: ['parent-details', parent?.id, gymId],
    queryFn: async () => {
      if (!parent?.id || !gymId) return null;
      
      // Get parent details with phone number
      const { data: parentData, error: parentError } = await supabase
        .from('users')
        .select('id, first_name, last_name, email, phone_number, avatar_url, created_at')
        .eq('id', parent.id)
        .single();

      if (parentError) {
        console.error('Error loading parent details:', parentError);
        return { parent: parent, children: [] };
      }

      // Get children and use first child's address for parent address
      const { data: childrenData, error: childrenError } = await supabase
        .from('students')
        .select('id, gym_id, parent_id, first_name, last_name, date_of_birth, gender, skill_level, avatar_url, address, city, state, zip, phone, email, medical_info, created_at')
        .eq('parent_id', parent.id)
        .eq('gym_id', gymId)
        .order('first_name', { ascending: true });

      if (childrenError) {
        console.error('Error loading children:', childrenError);
      }

      // Get address from first child (assuming family shares same address)
      const firstChild = childrenData?.[0];
      
      return {
        parent: {
          ...parentData,
          children_count: childrenData?.length || 0,
          address: firstChild?.address,
          city: firstChild?.city,
          state: firstChild?.state,
          zip: firstChild?.zip,
        },
        children: childrenData || []
      };
    },
    enabled: !!parent?.id && !!gymId && isOpen,
  });

  const children = parentDetails?.children || [];
  const displayParent = parentDetails?.parent || parent;

  const handleChildClick = (child: Student) => {
    setSelectedStudent(child);
    setIsStudentDialogOpen(true);
  };

  const handleStudentDialogClose = () => {
    setIsStudentDialogOpen(false);
    setSelectedStudent(null);
  };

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
                      <p>{displayParent.email}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Phone Number</p>
                      <p>{displayParent.phone_number || 'Not provided'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Joined</p>
                      <p>{formatDate(displayParent.created_at)}</p>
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
                  
                  {/* Address Information */}
                  {(displayParent.address || displayParent.city || displayParent.state || displayParent.zip) && (
                    <div className="mt-4 pt-4 border-t">
                      <p className="text-sm text-muted-foreground mb-2">Address</p>
                      <div className="text-sm">
                        {displayParent.address && <p>{displayParent.address}</p>}
                        {(displayParent.city || displayParent.state || displayParent.zip) && (
                          <p>
                            {displayParent.city && displayParent.city}
                            {displayParent.city && displayParent.state && ', '}
                            {displayParent.state && displayParent.state}
                            {displayParent.zip && ` ${displayParent.zip}`}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            {/* Gym Credits */}
            <div>
              <h3 className="font-medium text-lg mb-3">Gym Credits</h3>
              <ParentCreditDisplay 
                parentId={parent.id} 
                parentName={`${parent.first_name} ${parent.last_name}`}
                showEditButton={true}
              />
            </div>
            
            {/* Children Information */}
            <div>
              <h3 className="font-medium text-lg mb-3">Enrolled Children</h3>
              {children && children.length > 0 ? (
                <div className="space-y-3">
                  {children.map((child: Student) => (
                    <Card 
                      key={child.id} 
                      className="cursor-pointer hover:bg-accent/50 transition-colors"
                      onClick={() => handleChildClick(child)}
                    >
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base flex items-center space-x-3">
                          <Avatar className="h-10 w-10">
                            {(() => {
                              const avatarUrl = getAvatarUrlWithFallback(child.avatar_url, `${child.first_name} ${child.last_name}`, 40);
                              console.log('Child avatar URL for', child.first_name, child.last_name, ':', avatarUrl);
                              return (
                                <AvatarImage 
                                  src={avatarUrl} 
                                  alt={`${child.first_name} ${child.last_name}`}
                                  onError={(e) => {
                                    console.log('Avatar failed to load for:', child.first_name, child.last_name, 'URL:', e.currentTarget.src);
                                  }}
                                  onLoad={() => {
                                    console.log('Avatar loaded successfully for:', child.first_name, child.last_name);
                                  }}
                                />
                              );
                            })()}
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
      
      {/* Student Details Dialog */}
      <StudentDetailsDialog
        student={selectedStudent}
        isOpen={isStudentDialogOpen}
        onClose={handleStudentDialogClose}
      />
    </Dialog>
  );
}