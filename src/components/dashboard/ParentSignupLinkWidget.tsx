
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Copy, ExternalLink, Settings } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import * as QRCode from 'qrcode.react';
import { withTimeout, getCache, setCache } from '@/utils/queryHelpers';

interface Gym {
  id: string;
  parent_signup_code: string | null;
  name: string;
  slug: string | null;
}

export const ParentSignupLinkWidget = React.memo(() => {
  const { profile } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [gym, setGym] = useState<Gym | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchGym = async () => {
      if (!profile?.gym_id) return;
      
      // Check cache first
      const cached = getCache(`parent_signup_${profile.gym_id}`);
      if (cached) {
        setGym(cached);
        setLoading(false);
        return;
      }
      
      try {
        // Fetch gym data directly using profile.gym_id
        const gymQuery = supabase
          .from('gyms')
          .select('id, parent_signup_code, name, slug')
          .eq('id', profile.gym_id)
          .maybeSingle();

        const result = await withTimeout(gymQuery, 8000) as any;
        const { data: gymData, error: gymError } = result;

        if (gymError) {
          console.error('Error fetching gym:', gymError);
        } else if (gymData) {
          setGym(gymData);
          setCache(`parent_signup_${profile.gym_id}`, gymData);
        }
      } catch (error) {
        console.error('Error in fetchGym:', error);
        // Try cached data as fallback
        const fallback = getCache(`parent_signup_${profile.gym_id}`);
        if (fallback) {
          setGym(fallback);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchGym();
  }, [profile?.gym_id]);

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

  const signupUrl = gym.slug 
    ? `https://portal.sparkmotion.io/${gym.slug}/`
    : `${window.location.origin}/parent-signup/${gym.parent_signup_code}`;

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
          <p className="text-xs text-muted-foreground">QR Code</p>
          <QRCode.QRCodeSVG value={signupUrl} size={100} />
        </div>
      </CardContent>
    </Card>
  );
});
