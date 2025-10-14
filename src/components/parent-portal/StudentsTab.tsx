import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Student } from '@/types/supabase';
import { StudentEditForm } from '@/components/students/StudentEditForm';
import { StudentDetailsDialog } from '@/components/students/StudentDetailsDialog';
import { StudentRegistrationWizard } from './StudentRegistrationWizard';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Pencil, Trash2, Plus, Users } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';

export function StudentsTab() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [showWizard, setShowWizard] = useState(false);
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
      setStudents((data || []) as Student[]);
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleAddStudent = () => setShowWizard(true);
  
  const handleFormSuccess = () => {
    fetchStudents();
    setShowWizard(false);
    setShowEditForm(false);
    setSelectedStudent(null);
  };

  const handleCancel = () => {
    setShowWizard(false);
    setShowEditForm(false);
    setSelectedStudent(null);
  };

  const handleEditStudent = (student: Student) => {
    setSelectedStudent(student);
    setShowEditForm(true);
  };

  const handleViewStudentDetails = (student: Student) => {
    setSelectedStudent(student);
    setShowDetailsDialog(true);
  };

  const handleDeleteStudent = async () => {
    if (!selectedStudent) return;
    try {
      const { error } = await supabase.from('students').delete().eq('id', selectedStudent.id);
      if (error) throw error;
      toast({ title: "Success", description: "Student deleted successfully" });
      fetchStudents();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setShowDeleteConfirm(false);
      setSelectedStudent(null);
    }
  };

  const getStudentInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  const calculateAge = (dateOfBirth?: string) => {
    if (!dateOfBirth) return null;
    const dob = new Date(dateOfBirth);
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) age--;
    return age;
  };

  if (loading) {
    return (
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (<Skeleton key={i} className="h-64" />))}
      </div>
    );
  }

  return (
    <>
      {showEditForm && selectedStudent ? (
        <Card>
          <CardHeader><CardTitle>Edit Student Information</CardTitle></CardHeader>
          <CardContent>
            <StudentEditForm student={selectedStudent} onSuccess={handleFormSuccess} onCancel={handleCancel} />
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <CardTitle>Your Children</CardTitle>
            <Button onClick={handleAddStudent} size="lg"><Plus className="h-4 w-4 mr-2" />Add Child</Button>
          </CardHeader>
          <CardContent>
            {students.length === 0 ? (
              <div className="text-center py-12">
                <Users className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold mb-2">No children registered yet</h3>
                <p className="text-muted-foreground mb-4">Get started by adding your first child</p>
                <Button onClick={handleAddStudent} size="lg"><Plus className="h-4 w-4 mr-2" />Add Your First Child</Button>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {students.map((student) => {
                  const age = calculateAge(student.date_of_birth);
                  return (
                    <Card key={student.id} className="hover:shadow-lg transition-all hover:-translate-y-1 cursor-pointer" onClick={() => handleViewStudentDetails(student)}>
                      <CardContent className="p-6">
                        <div className="flex flex-col items-center text-center mb-4">
                          <Avatar className="h-20 w-20 mb-3">
                            <AvatarImage src={student.avatar_url} />
                            <AvatarFallback className="text-2xl">{getStudentInitials(student.first_name, student.last_name)}</AvatarFallback>
                          </Avatar>
                          <h3 className="font-bold text-lg">{student.first_name} {student.last_name}</h3>
                          {age && <p className="text-sm text-muted-foreground">{age} years old</p>}
                        </div>
                        <div className="space-y-2 mb-4">
                          {student.skill_level && <div className="flex justify-center"><Badge variant="secondary">{student.skill_level}</Badge></div>}
                        </div>
                        <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                          <Button variant="outline" size="sm" className="flex-1" onClick={() => handleEditStudent(student)}>
                            <Pencil className="h-4 w-4 mr-1" />Edit
                          </Button>
                          <Button variant="outline" size="sm" className="flex-1" onClick={() => { setSelectedStudent(student); setShowDeleteConfirm(true); }}>
                            <Trash2 className="h-4 w-4 text-destructive mr-1" />Delete
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}
      <StudentRegistrationWizard isOpen={showWizard} onClose={() => setShowWizard(false)} onSuccess={handleFormSuccess} />
      <StudentDetailsDialog student={selectedStudent} isOpen={showDetailsDialog} onClose={() => setShowDetailsDialog(false)} />
      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>This will permanently delete {selectedStudent?.first_name} {selectedStudent?.last_name}.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteStudent} className="bg-destructive text-destructive-foreground">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
