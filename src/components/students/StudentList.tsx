
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useNavigate } from 'react-router-dom';
import { getAvatarUrlWithFallback, handleAvatarError } from '@/utils/avatarUtils';

interface Student {
  id: string;
  first_name: string;
  last_name: string;
  date_of_birth?: string;
  gender?: string;
  skill_level?: string;
  email?: string;
  phone?: string;
  avatar_url?: string;
}

interface StudentListProps {
  students: Student[];
  isLoading: boolean;
}

export function StudentList({ students, isLoading }: StudentListProps) {
  const navigate = useNavigate();
  
  // Function to get initials from name
  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };
  
  // Function to get badge color based on skill level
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

  // Calculate age from date of birth
  const calculateAge = (dateOfBirth?: string) => {
    if (!dateOfBirth) return 'N/A';
    
    const birthDate = new Date(dateOfBirth);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDifference = today.getMonth() - birthDate.getMonth();
    
    if (monthDifference < 0 || (monthDifference === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    
    return age;
  };

  // Handle student click to navigate to details page
  const handleStudentClick = (studentId: string) => {
    navigate(`/students/${studentId}`);
  };

  // For the empty state when no students exist yet
  if (!isLoading && students.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Student Roster</CardTitle>
          <CardDescription>
            You don't have any students registered yet
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center py-10">
          <div className="text-center space-y-3">
            <p className="text-muted-foreground">
              Click the "Add New Student" button to register your first student
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Student Roster</CardTitle>
        <CardDescription>
          {students.length} students registered
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Student</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Skill Level</TableHead>
              <TableHead>Age</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-10">
                  Loading students...
                </TableCell>
              </TableRow>
            ) : (
              students.map((student) => (
                <TableRow 
                  key={student.id} 
                  className="cursor-pointer hover:bg-muted/60"
                  onClick={() => handleStudentClick(student.id)}
                >
                  <TableCell className="font-medium">
                    <div className="flex items-center space-x-3">
                      <Avatar>
                        <AvatarImage 
                          src={getAvatarUrlWithFallback(student.avatar_url, `${student.first_name} ${student.last_name}`)} 
                          alt={`${student.first_name} ${student.last_name}`}
                          onError={(e) => handleAvatarError(e, `${student.first_name} ${student.last_name}`)}
                        />
                        <AvatarFallback>
                          {getInitials(student.first_name, student.last_name)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-medium">{student.first_name} {student.last_name}</div>
                        <div className="text-sm text-muted-foreground">{student.gender || 'Not specified'}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {student.email && <div className="text-sm">{student.email}</div>}
                    {student.phone && <div className="text-sm text-muted-foreground">{student.phone}</div>}
                  </TableCell>
                  <TableCell>
                    {getSkillLevelBadge(student.skill_level)}
                  </TableCell>
                  <TableCell>
                    {calculateAge(student.date_of_birth)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
