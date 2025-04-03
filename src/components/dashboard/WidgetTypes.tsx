
import { ReactNode } from 'react';
import { StatCard } from '@/components/dashboard/StatCard';
import { QuickActions } from '@/components/dashboard/QuickActions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Users, Calendar, CreditCard, TrendingUp } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { useAuth } from '@/contexts/AuthContext';

// Define the widget interface
export interface WidgetDefinition {
  id: string;
  name: string;
  description: string;
  component: ReactNode;
  defaultWidth: 'full' | 'half' | 'third';
}

// Widget components
export const StatsWidget = () => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
    <StatCard 
      title="Total Students" 
      value="248" 
      icon={<Users className="h-4 w-4" />} 
      trend={{ value: "12%", isPositive: true }}
    />
    <StatCard 
      title="Classes This Week" 
      value="56" 
      icon={<Calendar className="h-4 w-4" />} 
    />
    <StatCard 
      title="Monthly Revenue" 
      value="$28,459" 
      icon={<CreditCard className="h-4 w-4" />} 
      trend={{ value: "8%", isPositive: true }}
    />
    <StatCard 
      title="New Enrollments" 
      value="32" 
      icon={<TrendingUp className="h-4 w-4" />} 
      variant="colored"
    />
  </div>
);

export const QuickActionsWidget = () => (
  <QuickActions />
);

export const StaffInvitationCodeWidget = () => {
  const { gymData } = useAuth();
  
  const copyGymCode = () => {
    if (gymData?.code) {
      navigator.clipboard.writeText(gymData.code);
    }
  };

  return (
    <Card className="mb-0 bg-muted/50 border-dashed">
      <CardContent className="pt-6">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <h3 className="text-lg font-medium">Staff Invitation Code</h3>
            <p className="text-sm text-muted-foreground">
              Share this code with your staff members so they can join your gym
            </p>
          </div>
          <div className="flex items-center gap-2">
            <code className="px-4 py-2 bg-background rounded-md font-mono text-lg">
              {gymData?.code || '------'}
            </code>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={copyGymCode}
            >
              Copy
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export const ParentSignupLinkWidget = () => {
  const { profile, gymData } = useAuth();
  
  const copySignupLink = (signupLink: string) => {
    navigator.clipboard.writeText(signupLink);
  };

  const signupLink = gymData?.parent_signup_code ? 
    `${window.location.origin}/parent-signup/${gymData.parent_signup_code}` : 
    '---';

  return (
    <Card>
      <CardHeader>
        <CardTitle>Parent Signup Link</CardTitle>
        <CardDescription>Share this link and QR code with parents to sign up for your gym</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="border p-4 rounded-lg">
          <h3 className="text-lg font-medium mb-2">{gymData?.name || 'Your Gym'}</h3>
          {gymData?.parent_signup_code ? (
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <p className="mb-2 text-sm text-muted-foreground">
                  Share this link with parents to allow them to sign up:
                </p>
                <div className="flex gap-2 mb-4">
                  <code className="flex-1 px-3 py-2 bg-muted rounded text-sm break-all">
                    {signupLink}
                  </code>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => copySignupLink(signupLink)}
                  >
                    Copy
                  </Button>
                </div>
              </div>
              <div className="flex flex-col items-center justify-center">
                <p className="mb-2 text-sm text-muted-foreground">Scan QR code to sign up:</p>
                <div className="bg-white p-2 rounded-lg">
                  <QRCodeCanvas 
                    value={signupLink} 
                    size={150} 
                  />
                </div>
              </div>
            </div>
          ) : (
            <div>
              <p className="text-amber-500 mb-4">
                No parent signup code is set. Please update the gym settings to enable parent signup.
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

// Define available widgets
export const availableWidgets: WidgetDefinition[] = [
  { 
    id: 'stats', 
    name: 'Key Stats', 
    description: 'Display important statistics about your gym',
    component: <StatsWidget />, 
    defaultWidth: 'full' 
  },
  { 
    id: 'quick-actions', 
    name: 'Quick Actions', 
    description: 'Access common tasks quickly',
    component: <QuickActionsWidget />, 
    defaultWidth: 'full' 
  },
  { 
    id: 'staff-invitation', 
    name: 'Staff Invitation Code', 
    description: 'Share code for staff to join your gym',
    component: <StaffInvitationCodeWidget />, 
    defaultWidth: 'full' 
  },
  { 
    id: 'parent-signup', 
    name: 'Parent Signup Link', 
    description: 'QR code and link for parent registration',
    component: <ParentSignupLinkWidget />, 
    defaultWidth: 'full' 
  }
];

// Default widget configuration
export const defaultWidgetIds: string[] = [
  'stats',
  'quick-actions',
  'staff-invitation',
  'parent-signup'
];
