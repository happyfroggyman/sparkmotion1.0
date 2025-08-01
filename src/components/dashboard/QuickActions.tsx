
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

export function QuickActions() {
  const navigate = useNavigate();

  // Handle navigation and actions
  const handleScheduleClass = () => navigate('/classes');
  const handleNewStudent = () => navigate('/students');
  const handlePayments = () => navigate('/classes?tab=payment');
  const handleSendMessage = () => {
    // Trigger the same messaging interface as the header
    const messageButton = document.querySelector('[data-message-trigger]') as HTMLButtonElement;
    if (messageButton) {
      messageButton.click();
    }
  };
  const handleViewReports = () => navigate('/reports');
  const handleAddInventory = () => navigate('/inventory');

  const actions = [
    { name: 'Schedule Class', icon: CalendarPlus, color: 'text-gym-purple', handler: handleScheduleClass },
    { name: 'New Student', icon: UserPlus, color: 'text-gym-blue', handler: handleNewStudent },
    { name: 'Payments', icon: DollarSign, color: 'text-gym-teal', handler: handlePayments },
    { name: 'Send Message', icon: MessageSquare, color: 'text-gym-coral', handler: handleSendMessage },
    { name: 'View Reports', icon: BarChart, color: 'text-gym-purple', handler: handleViewReports },
    { name: 'Add Inventory', icon: ShoppingBag, color: 'text-gym-blue', handler: handleAddInventory },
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
              onClick={action.handler}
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
