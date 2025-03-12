
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ClassCalendar } from '@/components/calendar/ClassCalendar';
import { Button } from '@/components/ui/button';
import { Plus, Filter } from 'lucide-react';

const Calendar = () => {
  return (
    <DashboardLayout>
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 mt-2">
        <div>
          <h1 className="text-3xl font-bold">Class Schedule</h1>
          <p className="text-muted-foreground">Manage your classes and bookings</p>
        </div>
        <div className="flex gap-2 mt-4 md:mt-0">
          <Button variant="outline" size="sm">
            <Filter className="h-4 w-4 mr-2" />
            Filter
          </Button>
          <Button size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Add Class
          </Button>
        </div>
      </div>
      
      {/* Calendar */}
      <div className="rounded-lg border border-border overflow-hidden h-[calc(100vh-12rem)]">
        <ClassCalendar />
      </div>
    </DashboardLayout>
  );
};

export default Calendar;
