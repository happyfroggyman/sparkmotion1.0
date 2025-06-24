
import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { ExternalLink, Settings } from 'lucide-react';

export const ParentSignupLinkWidget: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [gym, setGym] = useState<{ id: string; parent_signup_code: string | null } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchGym = async () => {
      if (user?.user_metadata?.gym_id) {
        try {
          const { data, error } = await supabase
            .from('gyms')
            .select('id, parent_signup_code')
            .eq('id', user.user_metadata.gym_id)
            .single();
          
          if (error) {
            console.error('Error fetching gym:', error);
          } else {
            setGym(data);
          }
        } catch (error) {
          console.error('Error fetching gym data:', error);
        }
      }
      setLoading(false);
    };

    fetchGym();
  }, [user]);

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  if (loading) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ExternalLink className="h-5 w-5" />
            Parent Signup Link
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Loading...</p>
        </CardContent>
      </Card>
    );
  }

  if (!gym?.parent_signup_code) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ExternalLink className="h-5 w-5" />
            Parent Signup Link
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-muted-foreground">
            No parent signup code is set. Please update the gym settings to enable parent signup.
          </p>
          <Button 
            variant="outline" 
            onClick={() => navigate('/settings')}
            className="flex items-center gap-2"
          >
            <Settings className="h-4 w-4" />
            Update Gym Settings
          </Button>
        </CardContent>
      </Card>
    );
  }

  const signupUrl = `${window.location.origin}/parent-signup/${gym.parent_signup_code}`;

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ExternalLink className="h-5 w-5" />
          Parent Signup Link
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">Share this link with parents to register:</p>
          <div className="p-3 bg-muted rounded-md">
            <code className="text-sm break-all">{signupUrl}</code>
          </div>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => copyToClipboard(signupUrl)}
          >
            Copy Link
          </Button>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => window.open(signupUrl, '_blank')}
          >
            <ExternalLink className="h-4 w-4 mr-1" />
            Open
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
