
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CalendarPlus, UserPlus, DollarSign, MessageSquare, BarChart, ShoppingBag } from 'lucide-react';

const actions = [
  { name: 'Add Class', icon: CalendarPlus },
  { name: 'New Student', icon: UserPlus },
  { name: 'Record Payment', icon: DollarSign },
  { name: 'Send Message', icon: MessageSquare },
  { name: 'View Reports', icon: BarChart },
  { name: 'Add Inventory', icon: ShoppingBag },
];

export function QuickActions() {
  return (
    <Card className="w-full h-full">
      <CardHeader>
        <CardTitle className="text-lg">Quick Actions</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {actions.map((action) => (
            <Button
              key={action.name}
              variant="outline"
              className="h-auto py-4 flex flex-col items-center gap-2"
            >
              <action.icon className="h-5 w-5" />
              <span className="text-xs">{action.name}</span>
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
