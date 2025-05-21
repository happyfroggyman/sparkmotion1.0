import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, CreditCard, Gift, Bell, CalendarCheck, User, UserPlus, Users, Trash2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { format } from "date-fns";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Student } from "@/types/supabase";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useNavigate } from "react-router-dom";
import { StudentForm } from "@/components/students/StudentForm";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { ScrollArea } from "@/components/ui/scroll-area";

export function ParentDashboard() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const currentDate = new Date();
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showStudentForm, setShowStudentForm] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [showStudentDetails, setShowStudentDetails] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  
  // Fetch students associated with the parent
  useEffect(() => {
    const fetchStudents = async () => {
      if (!profile?.id) return;
      
      setIsLoading(true);
      try {
        const { data, error } = await supabase
          .from('students')
          .select('*')
          .eq('parent_id', profile.id);
          
        if (error) throw error;
        
        setStudents(data || []);
      } catch (error: any) {
        console.error('Error fetching students:', error.message);
        toast({
          title: "Error",
          description: "Failed to fetch student information.",
          variant: "destructive"
        });
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchStudents();
  }, [profile?.id, toast]);
  
  // Function to handle adding a new student
  const handleAddStudent = () => {
    setShowStudentForm(true);
  };
  
  // Function to handle successful student registration
  const handleStudentFormSuccess = () => {
    setShowStudentForm(false);
    // Refresh the student list
    if (profile?.id) {
      supabase
        .from('students')
        .select('*')
        .eq('parent_id', profile.id)
        .then(({ data, error }) => {
          if (error) {
            console.error('Error refreshing students:', error.message);
            return;
          }
          setStudents(data || []);
        });
    }
  };
  
  // Function to handle clicking on a student
  const handleStudentClick = (student: Student) => {
    setSelectedStudent(student);
    setShowStudentDetails(true);
  };

  // Function to handle removing a student
  const handleRemoveStudent = async () => {
    if (!selectedStudent) return;

    try {
      const { error } = await supabase
        .from('students')
        .delete()
        .eq('id', selectedStudent.id);
        
      if (error) throw error;

      toast({
        title: "Student Removed",
        description: `${selectedStudent.first_name} ${selectedStudent.last_name} has been removed from your account.`,
      });

      // Close dialogs and refresh student list
      setShowDeleteConfirm(false);
      setShowStudentDetails(false);
      setSelectedStudent(null);

      // Update students list
      setStudents(students.filter(s => s.id !== selectedStudent.id));
    } catch (error: any) {
      console.error('Error removing student:', error.message);
      toast({
        title: "Error",
        description: "Failed to remove student. Please try again.",
        variant: "destructive"
      });
    }
  };
  
  // Function to get initials for avatar
  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };
  
  // Function to format date
  const formatDateDisplay = (dateString?: string) => {
    if (!dateString) return 'Not provided';
    try {
      const date = new Date(dateString);
      return format(date, 'MMM d, yyyy');
    } catch (e) {
      return dateString;
    }
  };
  
  // Mock data for upcoming events and payments
  const upcomingClasses = [
    { id: 1, name: "Gymnastics Level 1", date: new Date(currentDate.getTime() + 86400000), instructor: "Coach Emma" },
    { id: 2, name: "Dance Fundamentals", date: new Date(currentDate.getTime() + 3 * 86400000), instructor: "Coach Michael" },
  ];
  
  const upcomingPayments = [
    { id: 1, description: "Monthly Tuition", amount: 85.00, dueDate: new Date(currentDate.getTime() + 5 * 86400000) },
    { id: 2, description: "Camp Registration", amount: 150.00, dueDate: new Date(currentDate.getTime() + 10 * 86400000) },
  ];

  const announcements = [
    { id: 1, title: "Summer Camp Registration Open", description: "Register now for our exciting summer camps!", date: "2023-06-01" },
    { id: 2, title: "Facility Closure", description: "Our facility will be closed on July 4th for Independence Day.", date: "2023-06-15" },
  ];

  // Quick actions for the dashboard
  const quickActions = [
    { title: "Enroll in Class", icon: CalendarCheck, action: "/parent-portal?tab=enrollment" },
    { title: "Make a Payment", icon: CreditCard, action: "/parent-portal?tab=payments" },
    { title: "View Skill Progress", icon: Gift, action: "/parent-portal?tab=progress" },
    { title: "Edit Profile", icon: User, action: "/parent-portal?tab=profile" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* Quick Actions Section */}
        {quickActions.map((action, i) => (
          <Card key={i} className="hover:shadow-md transition-shadow">
            <CardContent className="p-4 flex flex-col items-center justify-center text-center h-full">
              <action.icon className="h-8 w-8 mb-2 text-primary" />
              <h3 className="text-lg font-medium">{action.title}</h3>
              <Button variant="link" className="mt-2 p-0">
                Go
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Student Registration Form Dialog */}
      <Dialog open={showStudentForm} onOpenChange={setShowStudentForm}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Register New Student</DialogTitle>
            <DialogDescription>
              Fill in the following information to register a new student.
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="h-[65vh] pr-4">
            <StudentForm 
              onSuccess={handleStudentFormSuccess} 
              onCancel={() => setShowStudentForm(false)} 
            />
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Student Details Dialog */}
      <Dialog open={showStudentDetails} onOpenChange={setShowStudentDetails}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>{selectedStudent?.first_name} {selectedStudent?.last_name}</DialogTitle>
            <DialogDescription>
              Student details
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-[65vh] pr-4">
            {selectedStudent && (
              <div className="space-y-6">
                <div className="flex items-center space-x-4">
                  <Avatar className="h-16 w-16">
                    {selectedStudent.avatar_url ? (
                      <AvatarImage src={selectedStudent.avatar_url} alt={`${selectedStudent.first_name} ${selectedStudent.last_name}`} />
                    ) : (
                      <AvatarFallback>
                        {getInitials(selectedStudent.first_name, selectedStudent.last_name)}
                      </AvatarFallback>
                    )}
                  </Avatar>
                  <div>
                    <h3 className="text-xl font-semibold">{selectedStudent.first_name} {selectedStudent.last_name}</h3>
                    {selectedStudent.skill_level && <p className="text-sm text-muted-foreground">Skill Level: {selectedStudent.skill_level}</p>}
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4 pt-4">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Date of Birth</p>
                    <p>{formatDateDisplay(selectedStudent.date_of_birth)}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Gender</p>
                    <p>{selectedStudent.gender || 'Not provided'}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Relationship</p>
                    <p>{selectedStudent.relationship || 'Not provided'}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Email</p>
                    <p>{selectedStudent.email || 'Not provided'}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Phone</p>
                    <p>{selectedStudent.phone || 'Not provided'}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm font-medium text-muted-foreground">Address</p>
                    <p>{selectedStudent.address ? selectedStudent.address : 'Not provided'}{selectedStudent.city ? `, ${selectedStudent.city}` : ''}{selectedStudent.state ? `, ${selectedStudent.state}` : ''}{selectedStudent.zip ? ` ${selectedStudent.zip}` : ''}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm font-medium text-muted-foreground">Medical Information</p>
                    <p>{selectedStudent.medical_info || 'None provided'}</p>
                  </div>
                </div>
                
                <DialogFooter className="pt-4">
                  <Button 
                    variant="destructive" 
                    onClick={() => setShowDeleteConfirm(true)} 
                    className="w-full sm:w-auto"
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Remove Student
                  </Button>
                </DialogFooter>
              </div>
            )}
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation dialog */}
      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove student from account?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove {selectedStudent?.first_name} {selectedStudent?.last_name} from your account? 
              This will remove all their information and class enrollments.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleRemoveStudent} className="bg-destructive text-destructive-foreground">
              Remove Student
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Your Students Section */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center">
            <Users className="mr-2 h-5 w-5" />
            Your Students
          </CardTitle>
          <CardDescription>Students associated with your account</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-4">
              <div className="animate-spin h-6 w-6 border-4 border-primary border-t-transparent rounded-full"></div>
            </div>
          ) : students.length > 0 ? (
            <div className="space-y-4">
              {students.map((student) => (
                <div 
                  key={student.id} 
                  className="flex items-center justify-between p-2 rounded-md hover:bg-muted cursor-pointer transition-colors"
                  onClick={() => handleStudentClick(student)}
                >
                  <div className="flex items-center space-x-3">
                    <Avatar>
                      {student.avatar_url ? (
                        <AvatarImage src={student.avatar_url} alt={`${student.first_name} ${student.last_name}`} />
                      ) : (
                        <AvatarFallback>
                          {getInitials(student.first_name, student.last_name)}
                        </AvatarFallback>
                      )}
                    </Avatar>
                    <div>
                      <p className="font-medium">{student.first_name} {student.last_name}</p>
                      <p className="text-sm text-muted-foreground">
                        {student.skill_level ? `Skill Level: ${student.skill_level}` : 'No skill level set'}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
              <div className="pt-2 text-center">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleAddStudent} 
                  className="flex items-center gap-2"
                >
                  <UserPlus className="h-4 w-4" />
                  Add Another Student
                </Button>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center">
              <Users className="mx-auto h-12 w-12 text-muted-foreground opacity-50 mb-4" />
              <h3 className="text-lg font-medium mb-2">No students registered</h3>
              <p className="text-muted-foreground mb-4">You haven't registered any students yet.</p>
              <Button 
                onClick={handleAddStudent} 
                className="flex items-center gap-2"
              >
                <UserPlus className="h-4 w-4" />
                Register Student
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center">
              <Calendar className="mr-2 h-5 w-5" />
              Upcoming Classes
            </CardTitle>
            <CardDescription>The next classes scheduled for your children</CardDescription>
          </CardHeader>
          <CardContent>
            {upcomingClasses.length > 0 ? (
              <ul className="space-y-4">
                {upcomingClasses.map((cls) => (
                  <li key={cls.id} className="flex justify-between items-center pb-2 border-b">
                    <div>
                      <p className="font-medium">{cls.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {format(cls.date, "EEE, MMM d, yyyy")} • {cls.instructor}
                      </p>
                    </div>
                    <Button variant="outline" size="sm">View</Button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-center py-4 text-muted-foreground">No upcoming classes</p>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center">
              <CreditCard className="mr-2 h-5 w-5" />
              Upcoming Payments
            </CardTitle>
            <CardDescription>Payments due in the next 30 days</CardDescription>
          </CardHeader>
          <CardContent>
            {upcomingPayments.length > 0 ? (
              <ul className="space-y-4">
                {upcomingPayments.map((payment) => (
                  <li key={payment.id} className="flex justify-between items-center pb-2 border-b">
                    <div>
                      <p className="font-medium">{payment.description}</p>
                      <p className="text-sm text-muted-foreground">
                        Due {format(payment.dueDate, "EEE, MMM d, yyyy")}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">${payment.amount.toFixed(2)}</p>
                      <Button variant="outline" size="sm">Pay Now</Button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-center py-4 text-muted-foreground">No upcoming payments</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center">
            <Bell className="mr-2 h-5 w-5" />
            Announcements & News
          </CardTitle>
          <CardDescription>Latest updates from the gym</CardDescription>
        </CardHeader>
        <CardContent>
          {/* Replace mock announcements with real data */}
          <AnnouncementsList />
        </CardContent>
      </Card>
    </div>
  );
}

// New component to display announcements with loading states
function AnnouncementsList() {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const fetchAnnouncements = async () => {
      try {
        setLoading(true);
        
        const { data, error } = await supabase
          .from("announcements")
          .select("*")
          .eq("is_active", true)
          .order("publish_date", { ascending: false })
          .limit(3);
          
        if (error) throw error;
        
        setAnnouncements(data);
      } catch (error) {
        console.error("Error fetching announcements:", error);
        toast({
          title: "Error",
          description: "Could not load announcements",
          variant: "destructive"
        });
        setAnnouncements([]);
      } finally {
        setLoading(false);
      }
    };
    
    fetchAnnouncements();
  }, [toast]);

  if (loading) {
    return (
      <div className="flex justify-center py-4">
        <div className="animate-spin h-6 w-6 border-4 border-primary border-t-transparent rounded-full"></div>
      </div>
    );
  }

  if (announcements.length === 0) {
    return <p className="text-center py-4 text-muted-foreground">No announcements</p>;
  }

  return (
    <ul className="space-y-4">
      {announcements.map((announcement) => (
        <li key={announcement.id} className="pb-3 border-b last:border-0">
          <div className="flex justify-between items-start mb-1">
            <h4 className="font-medium">{announcement.title}</h4>
            <span className="text-xs text-muted-foreground">
              {format(new Date(announcement.publish_date), "MMM d, yyyy")}
            </span>
          </div>
          <p className="text-sm line-clamp-2">{announcement.content}</p>
        </li>
      ))}
    </ul>
  );
}
