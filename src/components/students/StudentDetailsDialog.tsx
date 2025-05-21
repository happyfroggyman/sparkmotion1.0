
import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Student } from "@/types/supabase";
import { ScrollArea } from "@/components/ui/scroll-area";

interface StudentDetailsDialogProps {
  student: Student | null;
  isOpen: boolean;
  onClose: () => void;
}

export function StudentDetailsDialog({ student, isOpen, onClose }: StudentDetailsDialogProps) {
  if (!student) return null;

  // Format date for display
  const formatDate = (dateString?: string): string => {
    if (!dateString) return 'Not provided';
    return new Date(dateString).toLocaleDateString();
  };

  // Get student initials for avatar fallback
  const getStudentInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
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

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="text-xl">{student.first_name} {student.last_name}</DialogTitle>
          <DialogDescription>Student details and information</DialogDescription>
        </DialogHeader>
        
        <ScrollArea className="h-[60vh] pr-4">
          <div className="space-y-6">
            {/* Personal Information */}
            <div>
              <h3 className="font-medium text-lg mb-2">Personal Information</h3>
              <div className="flex items-start mb-4">
                <Avatar className="h-16 w-16 mr-4">
                  <AvatarImage src={student.avatar_url} alt={`${student.first_name} ${student.last_name}`} />
                  <AvatarFallback>
                    {getStudentInitials(student.first_name, student.last_name)}
                  </AvatarFallback>
                </Avatar>
                
                <div className="flex-1">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Date of Birth</p>
                      <p>{formatDate(student.date_of_birth)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Age</p>
                      <p>{calculateAge(student.date_of_birth)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Gender</p>
                      <p>{student.gender || 'Not provided'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Skill Level</p>
                      <p>
                        {student.skill_level ? (
                          <Badge variant="secondary">{student.skill_level}</Badge>
                        ) : (
                          'Not set'
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Contact Information */}
            <div>
              <h3 className="font-medium text-lg mb-2">Contact Information</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Email</p>
                  <p>{student.email || 'Not provided'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Phone</p>
                  <p>{student.phone || 'Not provided'}</p>
                </div>
              </div>
            </div>
            
            {/* Address Information */}
            {(student.address || student.city || student.state || student.zip) && (
              <div>
                <h3 className="font-medium text-lg mb-2">Address</h3>
                <p>{student.address || 'No street address'}</p>
                <p>
                  {[
                    student.city || '',
                    student.state || '',
                    student.zip || ''
                  ].filter(Boolean).join(', ')}
                </p>
              </div>
            )}
            
            {/* Medical Information */}
            {student.medical_info && (
              <div>
                <h3 className="font-medium text-lg mb-2">Medical Information</h3>
                <p>{student.medical_info}</p>
              </div>
            )}
            
            {/* Additional Notes */}
            {student.notes && (
              <div>
                <h3 className="font-medium text-lg mb-2">Additional Notes</h3>
                <p>{student.notes}</p>
              </div>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
