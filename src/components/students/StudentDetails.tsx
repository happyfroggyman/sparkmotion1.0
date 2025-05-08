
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
interface Instructor {
  id: string;
  name: string;
  email: string;
  // Include other relevant instructor properties
}

interface Class {
  id: string;
  name: string;
  start_time: string;
  end_time: string;
  date: string;
  instructor: string;
  instructorDetails?: Instructor; // Making instructorDetails optional
}

interface ClassEnrollment {
  id: string;
  class: Class;
}

interface Student {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    phone_number: string;
    date_of_birth: string;
    address: string;
    emergency_contact_name: string;
    emergency_contact_phone: string;
    medical_notes: string;
    notes: string;
    image_url: string;
    gym_id: string;
    created_at: string;
    updated_at: string;
}

interface StudentDetailsProps {
  student?: Student;
  classes?: ClassEnrollment[];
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
            setStudent(response.data);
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
            const response = await supabase
                .from('class_enrollments')
                .select(`
                    id,
                    class:classes (
                        id,
                        name,
                        start_time,
                        end_time,
                        date,
                        instructor
                    )
                `)
                .eq('student_id', studentId);
                
            if (response.error) throw response.error;
            setClasses(response.data);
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
                                <AvatarImage src={student.image_url} />
                                <AvatarFallback>{student.first_name[0]}{student.last_name[0]}</AvatarFallback>
                            </Avatar>
                            <div>
                                <h2 className="text-lg font-semibold">{student.first_name} {student.last_name}</h2>
                                <p className="text-sm text-muted-foreground">Email: {student.email}</p>
                                <p className="text-sm text-muted-foreground">Phone: {student.phone_number}</p>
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
                                                    "N/A"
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
                        <p><strong>Medical Notes:</strong> {student.medical_notes}</p>
                        <p><strong>Notes:</strong> {student.notes}</p>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};

export default StudentDetails;
