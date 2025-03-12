
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StudentForm } from '@/components/students/StudentForm';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

const Students = () => {
  return (
    <DashboardLayout>
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 mt-2">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Add New Student</h1>
            <p className="text-muted-foreground">Register a new student to the system</p>
          </div>
        </div>
      </div>
      
      {/* Student Form */}
      <StudentForm />
    </DashboardLayout>
  );
};

export default Students;
