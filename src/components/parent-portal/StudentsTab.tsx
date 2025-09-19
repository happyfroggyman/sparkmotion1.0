import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PlusCircle, Pencil, Trash2 } from "lucide-react";
import { StudentForm } from "@/components/students/StudentForm";
import { StudentEditForm } from "@/components/students/StudentEditForm";
import { Student } from "@/types/supabase";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { StudentDetailsDialog } from "@/components/students/StudentDetailsDialog";

export function StudentsTab() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);
  const { profile } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    fetchStudents();
  }, [profile?.id]);

  const fetchStudents = async () => {
    if (!profile?.id) return;

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('students')
        .select('*')
        .eq('parent_id', profile.id);
        
      if (error) throw error;
      
      // Map database fields to Student interface
      const mappedStudents = (data || []).map((student: any) => ({
        ...student,
        dob: student.date_of_birth || null
      }));
      setStudents(mappedStudents);
    } catch (error: any) {
      console.error('Error fetching students:', error.message);
      toast({
        title: "Error",
        description: "Failed to fetch students. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Get student initials for avatar fallback
  const getStudentInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  const handleAddStudent = () => {
    setSelectedStudent(null);
    setShowAddForm(true);
    setShowEditForm(false);
  };

  const handleEditStudent = (student: Student) => {
    setSelectedStudent(student);
    setShowEditForm(true);
    setShowAddForm(false);
  };

  const handleViewStudentDetails = (student: Student) => {
    setSelectedStudent(student);
    setShowDetailsDialog(true);
  };

  const handleDeleteStudent = async () => {
    if (!selectedStudent) return;

    try {
      const { error } = await supabase
        .from('students')
        .delete()
        .eq('id', selectedStudent.id);

      if (error) throw error;

      toast({
        title: "Student deleted",
        description: "The student has been removed from your account.",
      });

      // Close dialogs and refresh student list
      setShowDeleteConfirm(false);
      fetchStudents();
      setSelectedStudent(null);
    } catch (error: any) {
      console.error('Error deleting student:', error.message);
      toast({
        title: "Error",
        description: "Failed to delete student. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleFormSuccess = () => {
    setShowAddForm(false);
    setShowEditForm(false);
    fetchStudents();
  };

  const handleCancel = () => {
    setShowAddForm(false);
    setShowEditForm(false);
  };

  const closeDetailsDialog = () => {
    setShowDetailsDialog(false);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-6">
        <div className="animate-spin h-6 w-6 border-4 border-primary border-t-transparent rounded-full"></div>
      </div>
    );
  }

  if (showAddForm) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Register New Student</CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[65vh] pr-4">
            <StudentForm onSuccess={handleFormSuccess} onCancel={handleCancel} />
          </ScrollArea>
        </CardContent>
      </Card>
    );
  }

  if (showEditForm && selectedStudent) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Edit Student</CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[65vh] pr-4">
            <StudentEditForm 
              student={selectedStudent} 
              onSuccess={handleFormSuccess} 
              onCancel={handleCancel} 
            />
          </ScrollArea>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Student details dialog */}
      <StudentDetailsDialog
        student={selectedStudent}
        isOpen={showDetailsDialog}
        onClose={closeDetailsDialog}
      />
      
      {/* Delete confirmation dialog */}
      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure you want to delete this student?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently remove the student from your account
              and all associated data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteStudent} className="bg-destructive text-destructive-foreground">
              Delete Student
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Your Students</CardTitle>
          <Button onClick={handleAddStudent} className="flex items-center gap-2">
            <PlusCircle className="h-4 w-4" />
            Register New Student
          </Button>
        </CardHeader>
        <CardContent>
          {students.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground mb-4">You haven't registered any students yet.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Date of Birth</TableHead>
                  <TableHead>Gender</TableHead>
                  <TableHead>Skill Level</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {students.map((student) => (
                  <TableRow 
                    key={student.id} 
                    onClick={() => handleViewStudentDetails(student)}
                    className="cursor-pointer hover:bg-muted/50"
                  >
                    <TableCell className="font-medium">
                      <div className="flex items-center space-x-3">
                        <Avatar>
                          {student.avatar_url ? (
                            <AvatarImage src={student.avatar_url} alt={`${student.first_name} ${student.last_name}`} />
                          ) : null}
                          <AvatarFallback>
                            {getStudentInitials(student.first_name, student.last_name)}
                          </AvatarFallback>
                        </Avatar>
                        <span>{student.first_name} {student.last_name}</span>
                      </div>
                    </TableCell>
                    <TableCell>{student.date_of_birth || 'Not provided'}</TableCell>
                    <TableCell>{student.gender || 'Not provided'}</TableCell>
                    <TableCell>{student.skill_level || 'Not set'}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEditStudent(student);
                          }}
                          className="h-8 w-8 p-0"
                        >
                          <Pencil className="h-4 w-4" />
                          <span className="sr-only">Edit</span>
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedStudent(student);
                            setShowDeleteConfirm(true);
                          }}
                          className="h-8 w-8 p-0 text-destructive hover:text-destructive-foreground hover:bg-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                          <span className="sr-only">Delete</span>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
