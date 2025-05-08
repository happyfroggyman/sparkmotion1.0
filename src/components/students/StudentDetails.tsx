
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Calendar } from 'lucide-react';
import { Calendar as CalendarIcon } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { format } from "date-fns"
import { DayPicker } from "react-day-picker"
import { useToast } from "@/components/ui/use-toast"
import { useAuth } from '@/contexts/AuthContext';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import { Separator } from "@/components/ui/separator"
import { Progress } from "@/components/ui/progress"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer"
import { Skeleton } from "@/components/ui/skeleton"
import { supabase } from '@/integrations/supabase/client'; // Import Supabase client directly

// Define types
// Update Student interface to match Supabase table schema
interface Student {
  id: string;
  first_name: string;
  last_name: string;
  gym_id: string;
  parent_id?: string;
  date_of_birth?: string;
  address?: string;
  email?: string;
  phone?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  medical_notes?: string;
  notes?: string;
  image_url?: string;
  avatar_url?: string;
  created_at?: string;
  updated_at?: string;
  city?: string;
  state?: string;
  zip?: string;
  gender?: string;
  medical_info?: string;
  parent_name?: string;
  relationship?: string;
  skill_level?: string;
}

interface Instructor {
  id: string;
  name: string;
  email: string;
}

interface Class {
  id: string;
  name: string;
  start_time: string;
  end_time: string;
  date: string;
  instructor: string;
  instructorDetails?: Instructor;
}

interface ClassEnrollment {
  id: string;
  class: Class;
}

// Type predicate to check if instructorDetails exists
function hasInstructorDetails(enrollment: ClassEnrollment): enrollment is ClassEnrollment & { class: { instructorDetails: Instructor } } {
  return enrollment.class.instructorDetails !== undefined;
}

const StudentDetails: React.FC = () => {
    const { studentId } = useParams<{ studentId: string }>();
    const [student, setStudent] = useState<Student | null>(null);
    const [classes, setClasses] = useState<ClassEnrollment[] | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const { toast } = useToast();
    const navigate = useNavigate();
    // Removed api from useAuth since it doesn't exist in AuthContextType

    useEffect(() => {
        if (studentId) {
            fetchStudentDetails(studentId);
            fetchStudentClasses(studentId);
        }
    }, [studentId]);

    const fetchStudentDetails = async (studentId: string) => {
        setIsLoading(true);
        try {
            const response = await supabase.from('students').select('*').eq('id', studentId).single();
            if (response.error) throw response.error;
            
            // Cast the data to Student type to ensure compatibility
            const studentData = response.data as Student;
            setStudent(studentData);
        } catch (error) {
            console.error("Error fetching student details:", error);
            toast({
                title: "Error",
                description: "Failed to load student details.",
                variant: "destructive",
            });
        } finally {
            setIsLoading(false);
        }
    };

    const fetchStudentClasses = async (studentId: string) => {
        setIsLoading(true);
        try {
            // Corrected from 'class_enrollments' to 'enrollments'
            const response = await supabase
                .from('enrollments')
                .select('id, class_id')
                .eq('student_id', studentId);
                
            if (response.error) throw response.error;
            
            const enrollmentData = response.data;
            console.log("Enrollment data:", enrollmentData);
            
            if (!enrollmentData || enrollmentData.length === 0) {
                setClasses([]);
                return;
            }
            
            // Get all class IDs to fetch class details
            const classIds = enrollmentData.map(enrollment => enrollment.class_id);
            
            // Fetch classes data
            const classesResponse = await supabase
                .from('classes')
                .select('*')
                .in('id', classIds);
                
            if (classesResponse.error) throw classesResponse.error;
            
            const classesData = classesResponse.data;
            console.log("Classes data:", classesData);
            
            // Map enrollment data to ClassEnrollment format
            const formattedClasses: ClassEnrollment[] = enrollmentData.map(enrollment => {
                const classData = classesData.find(c => c.id === enrollment.class_id);
                if (!classData) return null;
                
                return {
                    id: enrollment.id,
                    class: {
                        id: classData.id,
                        name: classData.name,
                        start_time: classData.start_time,
                        end_time: classData.end_time,
                        date: classData.date,
                        instructor: classData.instructor
                    }
                };
            }).filter(Boolean) as ClassEnrollment[];
            
            setClasses(formattedClasses);
        } catch (error) {
            console.error("Error fetching student classes:", error);
             toast({
                title: "Error",
                description: "Failed to load student's classes.",
                variant: "destructive",
            });
        } finally {
            setIsLoading(false);
        }
    };

    if (isLoading) {
        return <p>Loading student details...</p>;
    }

    if (!student) {
        return <p>Student not found.</p>;
    }

    return (
        <div className="container mx-auto py-8">
            <div className="mb-8">
                <h1 className="text-2xl font-bold">Student Details</h1>
                <Button variant="outline" onClick={() => navigate('/students')}>Back to Students</Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Personal Information Card */}
                <Card>
                    <CardHeader>
                        <CardTitle>Personal Information</CardTitle>
                        <CardDescription>Details about the student</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center space-x-4 mb-4">
                            <Avatar>
                                <AvatarImage src={student.avatar_url || student.image_url} />
                                <AvatarFallback>{student.first_name[0]}{student.last_name[0]}</AvatarFallback>
                            </Avatar>
                            <div>
                                <h2 className="text-lg font-semibold">{student.first_name} {student.last_name}</h2>
                                <p className="text-sm text-muted-foreground">Email: {student.email}</p>
                                <p className="text-sm text-muted-foreground">Phone: {student.phone}</p>
                            </div>
                        </div>
                        <Separator />
                        <div className="mt-4">
                            <p><strong>Date of Birth:</strong> {student.date_of_birth}</p>
                            <p><strong>Address:</strong> {student.address}</p>
                        </div>
                    </CardContent>
                </Card>

                {/* Emergency Contact Card */}
                <Card>
                    <CardHeader>
                        <CardTitle>Emergency Contact</CardTitle>
                        <CardDescription>Details for emergency situations</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p><strong>Name:</strong> {student.emergency_contact_name}</p>
                        <p><strong>Phone:</strong> {student.emergency_contact_phone}</p>
                    </CardContent>
                </Card>
            </div>

            <div className="mt-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Classes</CardTitle>
                        <CardDescription>List of enrolled classes</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {classes && classes.length > 0 ? (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Class Name</TableHead>
                                        <TableHead>Date</TableHead>
                                        <TableHead>Time</TableHead>
                                        <TableHead>Instructor</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {classes.map((enrollment) => (
                                        <TableRow key={enrollment.id}>
                                            <TableCell>{enrollment.class.name}</TableCell>
                                            <TableCell>{enrollment.class.date}</TableCell>
                                            <TableCell>{enrollment.class.start_time} - {enrollment.class.end_time}</TableCell>
                                            <TableCell>
                                                {hasInstructorDetails(enrollment) ? (
                                                    enrollment.class.instructorDetails.name
                                                ) : (
                                                    enrollment.class.instructor || "N/A"
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        ) : (
                            <p>No classes enrolled.</p>
                        )}
                    </CardContent>
                </Card>
            </div>

            <div className="mt-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Additional Information</CardTitle>
                        <CardDescription>Medical notes and other details</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p><strong>Medical Notes:</strong> {student.medical_notes || student.medical_info || "None"}</p>
                        <p><strong>Notes:</strong> {student.notes || "None"}</p>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};

export default StudentDetails;
