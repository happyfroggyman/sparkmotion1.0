
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Copy, ExternalLink, Settings } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import QRCode from 'qrcode.react';

interface Gym {
  id: string;
  parent_signup_code: string | null;
  name: string;
}

export function ParentSignupLinkWidget() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [gym, setGym] = useState<Gym | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchGym = async () => {
      if (!profile?.id) return;
      
      try {
        // Get user's gym_id from users table
        const { data: userData, error: userError } = await supabase
          .from('users')
          .select('gym_id')
          .eq('id', profile.id)
          .single();

        if (userError || !userData?.gym_id) {
          console.error('Error fetching user gym:', userError);
          setLoading(false);
          return;
        }

        // Fetch gym data including parent_signup_code
        const { data: gymData, error: gymError } = await supabase
          .from('gyms')
          .select('id, parent_signup_code, name')
          .eq('id', userData.gym_id)
          .single();

        if (gymError) {
          console.error('Error fetching gym:', gymError);
        } else {
          console.log('Gym data fetched:', gymData);
          setGym(gymData);
        }
      } catch (error) {
        console.error('Error in fetchGym:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchGym();
  }, [profile?.id]);

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: 'Copied!',
        description: 'Parent signup link copied to clipboard',
      });
    } catch (error) {
      console.error('Failed to copy:', error);
      toast({
        title: 'Copy failed',
        description: 'Could not copy to clipboard',
        variant: 'destructive',
      });
    }
  };

  const openLink = (url: string) => {
    window.open(url, '_blank');
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Parent Signup Link</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Loading...</p>
        </CardContent>
      </Card>
    );
  }

  if (!gym?.parent_signup_code) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Parent Signup Link</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground">
            No parent signup code is set for your gym.
          </p>
          <Button 
            variant="outline" 
            onClick={() => navigate('/settings')}
            className="w-full"
          >
            <Settings className="h-4 w-4 mr-2" />
            Update Gym Settings
          </Button>
        </CardContent>
      </Card>
    );
  }

  const signupUrl = `${window.location.origin}/parent-signup?code=${gym.parent_signup_code}`;
  console.log('Rendering QR code with link:', signupUrl);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Parent Signup Link</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">
            Share this link with parents to allow them to sign up:
          </p>
          <div className="p-3 bg-muted rounded-md text-sm font-mono break-all">
            {signupUrl}
          </div>
        </div>
        
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => copyToClipboard(signupUrl)}
            className="flex-1"
          >
            <Copy className="h-4 w-4 mr-2" />
            Copy Link
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => openLink(signupUrl)}
            className="flex-1"
          >
            <ExternalLink className="h-4 w-4 mr-2" />
            Open
          </Button>
        </div>

        <div className="flex flex-col items-center space-y-2">
          <p className="text-xs text-muted-foreground">Scan QR Code:</p>
          <div style={{ position: 'relative', display: 'block' }}>
            <QRCode 
              value={signupUrl} 
              size={100}
              level="M"
              includeMargin={true}
              className="border rounded-md p-2 bg-white"
              title="Scan to join as a parent"
            />
            {process.env.NODE_ENV === 'development' && (
              <p style={{ fontSize: '10px', color: 'gray', textAlign: 'center', marginTop: '5px' }}>
                QR Debug: Check console for errors
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
