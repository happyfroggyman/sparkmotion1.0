
import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, RefreshCw } from 'lucide-react';

const GymSettings: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [parentSignupCode, setParentSignupCode] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);

  useEffect(() => {
    const fetchGym = async () => {
      if (user?.user_metadata?.gym_id) {
        try {
          const { data, error } = await supabase
            .from('gyms')
            .select('parent_signup_code')
            .eq('id', user.user_metadata.gym_id)
            .single();
          
          if (error) {
            console.error('Error fetching gym:', error);
            toast({ 
              title: "Error", 
              description: "Failed to load gym settings", 
              variant: "destructive" 
            });
          } else {
            setParentSignupCode(data.parent_signup_code || '');
          }
        } catch (error) {
          console.error('Error fetching gym data:', error);
        }
      }
      setFetchLoading(false);
    };

    fetchGym();
  }, [user, toast]);

  const generateRandomCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setParentSignupCode(result);
  };

  const handleSave = async () => {
    if (!user?.user_metadata?.gym_id) {
      toast({ 
        title: "Error", 
        description: "No gym ID found", 
        variant: "destructive" 
      });
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase
        .from('gyms')
        .update({ parent_signup_code: parentSignupCode.trim() || null })
        .eq('id', user.user_metadata.gym_id);
      
      if (error) {
        console.error('Error updating gym:', error);
        toast({ 
          title: "Error", 
          description: error.message, 
          variant: "destructive" 
        });
      } else {
        toast({ 
          title: "Success", 
          description: "Parent signup code updated successfully", 
          variant: "default" 
        });
      }
    } catch (error) {
      console.error('Error saving gym settings:', error);
      toast({ 
        title: "Error", 
        description: "Failed to save settings", 
        variant: "destructive" 
      });
    }
    setLoading(false);
  };

  if (fetchLoading) {
    return (
      <div className="p-6">
        <div className="flex items-center gap-2 mb-6">
          <Button variant="ghost" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <h1 className="text-2xl font-bold">Gym Settings</h1>
        </div>
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex items-center gap-2 mb-6">
        <Button variant="ghost" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <h1 className="text-2xl font-bold">Gym Settings</h1>
      </div>
      
      <div className="max-w-2xl space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Parent Signup Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="parentSignupCode">Parent Signup Code</Label>
              <div className="flex gap-2">
                <Input
                  id="parentSignupCode"
                  type="text"
                  value={parentSignupCode}
                  onChange={(e) => setParentSignupCode(e.target.value.toUpperCase())}
                  placeholder="Enter or generate a signup code"
                  maxLength={10}
                />
                <Button 
                  variant="outline" 
                  onClick={generateRandomCode}
                  disabled={loading}
                >
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-sm text-muted-foreground">
                This code will be used to generate the parent signup link. Parents will use this code to register their children.
              </p>
            </div>
            
            {parentSignupCode && (
              <div className="space-y-2">
                <Label>Generated Signup URL:</Label>
                <div className="p-3 bg-muted rounded-md">
                  <code className="text-sm break-all">
                    {`${window.location.origin}/parent-signup/${parentSignupCode}`}
                  </code>
                </div>
              </div>
            )}
            
            <Button 
              onClick={handleSave} 
              disabled={loading}
              className="flex items-center gap-2"
            >
              {loading ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save Settings
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default GymSettings;
