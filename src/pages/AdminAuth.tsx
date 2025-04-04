
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthForms } from '@/components/auth/AuthForms';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

const AdminAuth = () => {
  const navigate = useNavigate();
  const { user, profile, refreshProfile } = useAuth();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const [hasRefreshed, setHasRefreshed] = useState(false);
  
  const handleAuthComplete = async () => {
    if (user && !hasRefreshed) {
      setIsProcessing(true);
      setHasRefreshed(true);
      
      const startTime = Date.now();
      const minimumProcessingTime = 1000; // 1 second minimum processing time
      
      try {
        // Only refresh profile if we don't already have a gym_id
        if (!profile?.gym_id) {
          console.log('Authentication complete, refreshing profile data...');
          await refreshProfile();
        }
        
        // Ensure processing state lasts at least the minimum duration
        const elapsedTime = Date.now() - startTime;
        if (elapsedTime < minimumProcessingTime) {
          await new Promise(resolve => setTimeout(resolve, minimumProcessingTime - elapsedTime));
        }
        
        if (profile?.gym_id) {
          console.log('User has a gym, redirecting to dashboard');
          navigate('/dashboard');
          return;
        }
        
        // If we reach here, there might be an issue with the gym creation
        toast({
          title: "Error",
          description: "Failed to associate your account with a gym. Please try again or contact support.",
          variant: "destructive"
        });
        setIsProcessing(false);
      } catch (error) {
        console.error('Error in handleAuthComplete:', error);
        toast({
          title: "Error",
          description: "An unexpected error occurred. Please try again.",
          variant: "destructive"
        });
        setIsProcessing(false);
      }
    }
  };
  
  // If user is already authenticated and has a gym, redirect to dashboard
  useEffect(() => {
    if (user && profile?.gym_id && !isProcessing) {
      console.log('User already authenticated and has gym_id, redirecting to dashboard');
      navigate('/dashboard');
    }
  }, [user, profile, navigate, isProcessing]);
  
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
        <div className="w-full max-w-md bg-card border rounded-lg shadow-sm p-6">
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold">Admin Portal</h1>
            <p className="text-muted-foreground mt-2">
              Log in or sign up to access the admin dashboard
            </p>
          </div>
          
          <AuthForms onComplete={handleAuthComplete} />
          
          {isProcessing && (
            <div className="text-center mt-4 text-sm text-muted-foreground">
              Processing your request...
            </div>
          )}
        </div>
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
