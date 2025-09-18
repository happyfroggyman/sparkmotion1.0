import React, { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Calendar, Clock, Users, User, GraduationCap, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { getInstructorName, getClassTypeName } from "@/utils/classDetailsUtils";

interface EnrollmentDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  enrollment: {
    id: string;
    className: string;
    student: string;
    studentId: string;
    schedule: string;
    startDate: string;
    endDate: string;
    status: string;
    classId: string;
    instructor?: string;
    classTypeId?: string;
    minAge?: number;
    maxAge?: number;
    maxStudents?: number;
    currentEnrollment?: number;
  } | null;
}

export function EnrollmentDetailsDialog({ open, onOpenChange, enrollment }: EnrollmentDetailsDialogProps) {
  const [isDropping, setIsDropping] = useState(false);
  const [dropReason, setDropReason] = useState("");
  const [showDropDialog, setShowDropDialog] = useState(false);
  const [instructorName, setInstructorName] = useState<string>("");
  const [classTypeName, setClassTypeName] = useState<string>("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Load additional details when dialog opens
  React.useEffect(() => {
    if (open && enrollment) {
      const loadDetails = async () => {
        try {
          if (enrollment.instructor) {
            const instructor = await getInstructorName(enrollment.instructor);
            setInstructorName(instructor);
          }
          if (enrollment.classTypeId) {
            const classType = await getClassTypeName(enrollment.classTypeId);
            setClassTypeName(classType);
          }
        } catch (error) {
          console.error('Error loading additional details:', error);
        }
      };
      loadDetails();
    }
  }, [open, enrollment]);

  const handleDropEnrollment = async () => {
    if (!enrollment) return;

    setIsDropping(true);
    try {
      console.log('Dropping enrollment:', enrollment.id);
      
      const { data, error } = await supabase
        .from('enrollments')
        .update({
          active: false,
          drop_date: new Date().toISOString(),
          drop_reason: dropReason || 'Parent requested withdrawal'
        })
        .eq('id', enrollment.id)
        .select();

      console.log('Drop enrollment response:', { data, error });

      if (error) {
        console.error('Supabase error:', error);
        throw error;
      }

      // Invalidate enrollments query to refresh the list
      queryClient.invalidateQueries({ queryKey: ['enrollments'] });

      toast({
        title: "Enrollment Dropped",
        description: `${enrollment.student} has been withdrawn from ${enrollment.className}.`,
      });

      setShowDropDialog(false);
      onOpenChange(false);
      setDropReason("");
    } catch (error: any) {
      console.error('Error dropping enrollment:', error);
      
      let errorMessage = "Failed to drop enrollment. Please try again.";
      
      if (error?.message?.includes('row-level security')) {
        errorMessage = "You don't have permission to modify this enrollment. Please contact support.";
      } else if (error?.message?.includes('not found')) {
        errorMessage = "Enrollment not found or already dropped.";
      } else if (error?.code === 'PGRST116') {
        errorMessage = "No rows updated. The enrollment may have already been dropped.";
      } else if (error?.message) {
        errorMessage = `Error: ${error.message}`;
      }
      
      toast({
        title: "Error Dropping Enrollment",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setIsDropping(false);
    }
  };

  if (!enrollment) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5" />
              Class Enrollment Details
            </DialogTitle>
            <DialogDescription>
              Detailed information about {enrollment.student}'s enrollment in {enrollment.className}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* Student and Class Info */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label className="text-sm font-medium text-muted-foreground">Student</Label>
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">{enrollment.student}</span>
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium text-muted-foreground">Class</Label>
                <div className="font-medium">{enrollment.className}</div>
              </div>
            </div>

            <Separator />

            {/* Class Details */}
            <div className="space-y-4">
              <h4 className="font-medium">Class Information</h4>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-muted-foreground">Schedule</Label>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span>{enrollment.schedule}</span>
                  </div>
                </div>
                {instructorName && (
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-muted-foreground">Instructor</Label>
                    <div>{instructorName}</div>
                  </div>
                )}
                {classTypeName && (
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-muted-foreground">Class Type</Label>
                    <div>{classTypeName}</div>
                  </div>
                )}
                {enrollment.maxStudents && (
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-muted-foreground">Class Capacity</Label>
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      <span>{enrollment.currentEnrollment || 0} / {enrollment.maxStudents} students</span>
                    </div>
                  </div>
                )}
                {(enrollment.minAge || enrollment.maxAge) && (
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-muted-foreground">Age Range</Label>
                    <div>
                      {enrollment.minAge && enrollment.maxAge 
                        ? `${enrollment.minAge} - ${enrollment.maxAge} years`
                        : enrollment.minAge 
                        ? `${enrollment.minAge}+ years`
                        : enrollment.maxAge 
                        ? `Up to ${enrollment.maxAge} years`
                        : 'All ages'
                      }
                    </div>
                  </div>
                )}
              </div>
            </div>

            <Separator />

            {/* Enrollment Details */}
            <div className="space-y-4">
              <h4 className="font-medium">Enrollment Information</h4>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-muted-foreground">Start Date</Label>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span>{enrollment.startDate}</span>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-muted-foreground">End Date</Label>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span>{enrollment.endDate}</span>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-muted-foreground">Status</Label>
                  <Badge 
                    variant={enrollment.status === 'active' ? 'default' : 'secondary'}
                    className={enrollment.status === 'active' ? 'bg-success text-success-foreground' : ''}
                  >
                    {enrollment.status.charAt(0).toUpperCase() + enrollment.status.slice(1)}
                  </Badge>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="flex justify-between">
            <AlertDialog open={showDropDialog} onOpenChange={setShowDropDialog}>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" disabled={enrollment.status !== 'active'}>
                  <AlertTriangle className="h-4 w-4 mr-2" />
                  Drop Enrollment
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Confirm Enrollment Drop</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to withdraw {enrollment.student} from {enrollment.className}? 
                    This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <div className="py-4">
                  <Label htmlFor="drop-reason">Reason for withdrawal (optional)</Label>
                  <Textarea
                    id="drop-reason"
                    placeholder="Please let us know why you're withdrawing from this class..."
                    value={dropReason}
                    onChange={(e) => setDropReason(e.target.value)}
                    className="mt-2"
                  />
                </div>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction 
                    onClick={handleDropEnrollment}
                    disabled={isDropping}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    {isDropping ? "Dropping..." : "Drop Enrollment"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}