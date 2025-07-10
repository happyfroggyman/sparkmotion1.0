import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Copy, Check, Users, Calendar, UserPlus, Zap } from 'lucide-react';
import { toast } from 'sonner';

export interface WidgetDefinition {
  id: string;
  name: string;
  description: string;
  component: React.FC;
}

// Widget Components
const TotalStudentsWidget: React.FC = () => {
  const [totalStudents, setTotalStudents] = useState<number>(0);

  useEffect(() => {
    const fetchTotalStudents = async () => {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*', { count: 'exact' });

        if (error) {
          console.error("Error fetching total students:", error);
          return;
        }

        setTotalStudents(data ? data.length : 0);
      } catch (err) {
        console.error("Unexpected error:", err);
      }
    };

    fetchTotalStudents();
  }, []);

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Total Students</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{totalStudents}</div>
      </CardContent>
    </Card>
  );
};

const QuickActionsWidget: React.FC = () => {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Quick Actions</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col space-y-2">
        <Button variant="outline" className="justify-start"><UserPlus className="mr-2" /> Add Student</Button>
        <Button variant="outline" className="justify-start"><Calendar className="mr-2" /> Schedule Class</Button>
        <Button variant="outline" className="justify-start"><Zap className="mr-2" /> Send Notification</Button>
      </CardContent>
    </Card>
  );
};

const ParentSignupLinkWidget: React.FC = () => {
  const [signupLink, setSignupLink] = useState<string>('https://app.sparkmotion.io/signup');
  const [copied, setCopied] = useState<boolean>(false);

  const handleCopyClick = () => {
    navigator.clipboard.writeText(signupLink);
    setCopied(true);
    toast.success("Signup link copied to clipboard!");

    setTimeout(() => {
      setCopied(false);
    }, 2000);
  };

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Parent Signup Link</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col space-y-4">
        <div className="text-sm text-muted-foreground">Share this link with parents to sign up their children.</div>
        <div className="flex items-center justify-between">
          <div className="truncate">{signupLink}</div>
          <Button variant="secondary" size="sm" onClick={handleCopyClick} disabled={copied}>
            {copied ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
            {copied ? "Copied!" : "Copy"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

const StaffInvitationCodeWidget: React.FC = () => {
  const [invitationCode, setInvitationCode] = useState<string>('SM-TEAM-2024');
  const [copied, setCopied] = useState<boolean>(false);

  const handleCopyClick = () => {
    navigator.clipboard.writeText(invitationCode);
    setCopied(true);
    toast.success("Invitation code copied to clipboard!");

    setTimeout(() => {
      setCopied(false);
    }, 2000);
  };

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Staff Invitation Code</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col space-y-4">
        <div className="text-sm text-muted-foreground">Share this code with staff members to join your team.</div>
        <div className="flex items-center justify-between">
          <div className="truncate">{invitationCode}</div>
          <Button variant="secondary" size="sm" onClick={handleCopyClick} disabled={copied}>
            {copied ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
            {copied ? "Copied!" : "Copy"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

const ClassCapacityWidget: React.FC = () => {
  const [currentCapacity, setCurrentCapacity] = useState<number>(15);
  const [maxCapacity, setMaxCapacity] = useState<number>(20);

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Class Capacity</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{currentCapacity} / {maxCapacity}</div>
        <div className="text-sm text-muted-foreground">Current class enrollment.</div>
      </CardContent>
    </Card>
  );
};

export const widgetDefinitions: WidgetDefinition[] = [
  { 
    id: 'total_students', 
    name: 'Total Students', 
    description: 'Display total number of enrolled students',
    component: TotalStudentsWidget 
  },
  { 
    id: 'quick_actions', 
    name: 'Quick Actions', 
    description: 'Quick access to common tasks',
    component: QuickActionsWidget 
  },
  { 
    id: 'parent_signup_link', 
    name: 'Parent Signup Link', 
    description: 'Share signup link for parents',
    component: ParentSignupLinkWidget 
  },
  { 
    id: 'staff_invitation_code', 
    name: 'Staff Invitation Code', 
    description: 'Share invitation code for staff members',
    component: StaffInvitationCodeWidget 
  },
  { 
    id: 'class_capacity', 
    name: 'Class Capacity', 
    description: 'Monitor class enrollment and capacity',
    component: ClassCapacityWidget 
  }
];
