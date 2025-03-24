
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, CreditCard, Gift, NotificationAlert, CalendarCheck, Bell } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { format } from "date-fns";

export function ParentDashboard() {
  const { profile } = useAuth();
  const currentDate = new Date();
  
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
    { title: "Edit Profile", icon: NotificationAlert, action: "/parent-portal?tab=profile" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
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
          {announcements.length > 0 ? (
            <ul className="space-y-4">
              {announcements.map((announcement) => (
                <li key={announcement.id} className="pb-3 border-b last:border-0">
                  <div className="flex justify-between items-start mb-1">
                    <h4 className="font-medium">{announcement.title}</h4>
                    <span className="text-xs text-muted-foreground">{announcement.date}</span>
                  </div>
                  <p className="text-sm">{announcement.description}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-center py-4 text-muted-foreground">No announcements</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
