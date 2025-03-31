import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthForms } from '@/components/auth/AuthForms';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';

const AdminAuth = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [gymName, setGymName] = useState('');
  const [isCreatingGym, setIsCreatingGym] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  const handleAuthComplete = async () => {
    if (user) {
      // Check if user already has a gym
      const { data, error } = await supabase
        .from('users')
        .select('gym_id, role')
        .eq('id', user.id)
        .single();
      
      if (error) {
        console.error('Error checking user gym:', error);
        toast({
          title: "Error",
          description: "There was a problem checking your account. Please try again.",
          variant: "destructive"
        });
        return;
      }
      
      // If user already has a gym, redirect to dashboard
      if (data?.gym_id) {
        navigate('/dashboard');
        return;
      }
      
      // Otherwise, show gym creation form
      setIsCreatingGym(true);
    }
  };
  
  const handleGymCreation = async () => {
    if (!gymName.trim()) {
      toast({
        title: "Gym name required",
        description: "Please enter a name for your gym",
        variant: "destructive"
      });
      return;
    }
    
    setIsLoading(true);
    try {
      // Create the gym
      const { data: gym, error: gymError } = await supabase
        .from('gyms')
        .insert([{ name: gymName }])
        .select()
        .single();
      
      if (gymError) throw gymError;
      
      if (user) {
        // Update the user record with the gym_id and set role to admin
        const { error: userError } = await supabase
          .from('users')
          .update({ 
            gym_id: gym.id,
            role: 'admin'
          })
          .eq('id', user.id);
        
        if (userError) throw userError;
      }
      
      toast({
        title: "Success!",
        description: "Your gym has been created successfully",
      });
      
      // Navigate to dashboard
      navigate('/dashboard');
    } catch (error) {
      console.error('Error creating gym:', error);
      toast({
        title: "Error",
        description: "There was a problem creating your gym. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20 flex flex-col">
      {/* Header */}
      <header className="border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-10">
        <div className="container mx-auto flex items-center p-4">
          <Button variant="ghost" onClick={() => navigate('/')} className="mr-2">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Home
          </Button>
          <h2 className="text-xl font-bold gym-gradient-text ml-auto">SparkMotion</h2>
        </div>
      </header>
      
      {/* Auth Container */}
      <div className="flex-1 flex items-center justify-center p-4">
        {!isCreatingGym ? (
          <div className="w-full max-w-md bg-card border rounded-lg shadow-sm p-6">
            <div className="text-center mb-6">
              <h1 className="text-2xl font-bold">Admin Portal</h1>
              <p className="text-muted-foreground mt-2">
                Log in or sign up to access the admin dashboard
              </p>
            </div>
            
            <AuthForms onComplete={handleAuthComplete} />
          </div>
        ) : (
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>Create Your Gym</CardTitle>
              <CardDescription>
                Set up your gymnastics facility to get started
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="gymName">Gym Name</Label>
                  <Input 
                    id="gymName"
                    value={gymName}
                    onChange={(e) => setGymName(e.target.value)}
                    placeholder="Enter your gym's name"
                  />
                </div>
                
                <Button 
                  className="w-full" 
                  onClick={handleGymCreation}
                  disabled={isLoading}
                >
                  {isLoading ? "Setting up..." : "Create Gym"}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
      
      {/* Footer */}
      <footer className="border-t py-6">
        <div className="container mx-auto text-center text-sm text-muted-foreground">
          © 2023 SparkMotion. All rights reserved.
        </div>
      </footer>
    </div>
  );
};

export default AdminAuth;
