
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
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
  onAddClass?: () => void;
  onRecordPayment?: () => void;
  onSendMessage?: () => void;
  onViewReports?: () => void;
  onAddInventory?: () => void;
}

export function QuickActions({
  onNewStudent,
  onAddClass,
  onRecordPayment,
  onSendMessage,
  onViewReports,
  onAddInventory
}: QuickActionsProps) {
  // Map of action names to their respective handlers
  const actionHandlers = {
    'Add Class': onAddClass,
    'New Student': onNewStudent,
    'Record Payment': onRecordPayment,
    'Send Message': onSendMessage,
    'View Reports': onViewReports,
    'Add Inventory': onAddInventory
  };

  const actions = [
    { name: 'Add Class', icon: CalendarPlus, color: 'text-purple-400' },
    { name: 'New Student', icon: UserPlus, color: 'text-blue-400' },
    { name: 'Record Payment', icon: DollarSign, color: 'text-green-400' },
    { name: 'Send Message', icon: MessageSquare, color: 'text-orange-400' },
    { name: 'View Reports', icon: BarChart, color: 'text-purple-400' },
    { name: 'Add Inventory', icon: ShoppingBag, color: 'text-blue-400' },
  ];

  return (
    <Card className="bg-slate-800/50 border-slate-700 backdrop-blur text-white">
      <CardHeader>
        <CardTitle className="text-lg text-white">Quick Actions</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {actions.map((action) => (
            <Button
              key={action.name}
              variant="outline"
              className="h-auto py-4 flex flex-col items-center gap-2 bg-slate-700/50 border-slate-600 text-white hover:bg-slate-600/50"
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
