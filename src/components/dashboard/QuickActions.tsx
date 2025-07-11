
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { 
  CalendarPlus, 
  UserPlus, 
  DollarSign, 
  MessageSquare, 
  BarChart, 
  ShoppingBag 
} from 'lucide-react';

// Define the props for the QuickActions component
interface QuickActionsProps {
  onNewStudent?: () => void;
  onScheduleClass?: () => void;
  onRecordPayment?: () => void;
  onSendMessage?: () => void;
  onViewReports?: () => void;
  onAddInventory?: () => void;
}

export function QuickActions({
  onNewStudent,
  onScheduleClass,
  onRecordPayment,
  onSendMessage,
  onViewReports,
  onAddInventory
}: QuickActionsProps) {
  const navigate = useNavigate();

  // Handle "Schedule Class" action with navigation
  const handleScheduleClass = () => {
    console.log('Schedule Class button clicked');
    if (onScheduleClass) {
      console.log('Using provided onScheduleClass callback');
      onScheduleClass();
    } else {
      console.log('Navigating to /classes');
      navigate('/classes');
    }
  };

  // Map of action names to their respective handlers
  const actionHandlers = {
    'Schedule Class': handleScheduleClass,
    'New Student': onNewStudent,
    'Record Payment': onRecordPayment,
    'Send Message': onSendMessage,
    'View Reports': onViewReports,
    'Add Inventory': onAddInventory
  };

  const actions = [
    { name: 'Schedule Class', icon: CalendarPlus, color: 'text-gym-purple' },
    { name: 'New Student', icon: UserPlus, color: 'text-gym-blue' },
    { name: 'Record Payment', icon: DollarSign, color: 'text-gym-teal' },
    { name: 'Send Message', icon: MessageSquare, color: 'text-gym-coral' },
    { name: 'View Reports', icon: BarChart, color: 'text-gym-purple' },
    { name: 'Add Inventory', icon: ShoppingBag, color: 'text-gym-blue' },
  ];

  return (
    <Card>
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
              onClick={actionHandlers[action.name as keyof typeof actionHandlers]}
            >
              <action.icon className={`h-5 w-5 ${action.color}`} />
              <span className="text-xs">{action.name}</span>
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
