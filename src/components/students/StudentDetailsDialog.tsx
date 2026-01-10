import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Student } from "@/types/supabase";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Pencil, X, Check } from "lucide-react";
import { getAvatarUrlWithFallback, handleAvatarError } from '@/utils/avatarUtils';

interface StudentDetailsDialogProps {
  student: Student | null;
  isOpen: boolean;
  onClose: () => void;
}

export function StudentDetailsDialog({ student, isOpen, onClose }: StudentDetailsDialogProps) {
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [editedNotes, setEditedNotes] = useState(student?.notes || '');
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  if (!student) return null;

  const handleSaveNotes = async () => {
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('students')
        .update({ notes: editedNotes })
        .eq('id', student.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Notes updated successfully",
      });
      
      setIsEditingNotes(false);
      // Update the local student object
      student.notes = editedNotes;
    } catch (error) {
      console.error('Error updating notes:', error);
      toast({
        title: "Error",
        description: "Failed to update notes",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setEditedNotes(student.notes || '');
    setIsEditingNotes(false);
  };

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
                  <AvatarImage 
                    src={getAvatarUrlWithFallback(student.avatar_url, `${student.first_name} ${student.last_name}`)} 
                    alt={`${student.first_name} ${student.last_name}`}
                    onError={(e) => handleAvatarError(e, `${student.first_name} ${student.last_name}`)}
                  />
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
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-medium text-lg">Additional Notes</h3>
                {!isEditingNotes ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsEditingNotes(true)}
                  >
                    <Pencil className="h-4 w-4 mr-1" />
                    Edit
                  </Button>
                ) : (
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleCancelEdit}
                      disabled={isSaving}
                    >
                      <X className="h-4 w-4 mr-1" />
                      Cancel
                    </Button>
                    <Button
                      variant="default"
                      size="sm"
                      onClick={handleSaveNotes}
                      disabled={isSaving}
                    >
                      <Check className="h-4 w-4 mr-1" />
                      Save
                    </Button>
                  </div>
                )}
              </div>
              
              {isEditingNotes ? (
                <Textarea
                  value={editedNotes}
                  onChange={(e) => setEditedNotes(e.target.value)}
                  placeholder="Add notes about this student..."
                  className="min-h-[100px]"
                  disabled={isSaving}
                />
              ) : (
                <p className="text-sm text-muted-foreground">
                  {student.notes || 'No notes added yet'}
                </p>
              )}
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
