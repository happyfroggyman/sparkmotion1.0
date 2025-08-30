import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { Clock, Mail, LogOut } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { useState } from "react";

const TrialExpired = () => {
  const { toast } = useToast();
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleContactSupport = () => {
    toast({ 
      title: "Contact Support", 
      description: "Please reach out to our support team to discuss your subscription options.", 
      variant: "default" 
    });
  };

  const handleLogout = async () => {
    setLoading(true);
    try {
      await signOut();
      toast({ 
        title: "Success", 
        description: "Logged out successfully.", 
        variant: "default" 
      });
      navigate('/login');
    } catch (error) {
      console.error('Logout error:', error);
      toast({ 
        title: "Error", 
        description: "Failed to log out. Please try again.", 
        variant: "destructive" 
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card className="border-border">
          <CardHeader className="text-center space-y-4">
            <div className="flex justify-center">
              <div className="rounded-full bg-orange-100 dark:bg-orange-900/20 p-3">
                <Clock className="h-8 w-8 text-orange-600 dark:text-orange-400" />
              </div>
            </div>
            <CardTitle className="text-2xl font-bold text-foreground">
              Trial Period Over
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <Alert className="border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-900/10">
              <Mail className="h-4 w-4 text-orange-600 dark:text-orange-400" />
              <AlertDescription className="text-orange-800 dark:text-orange-200">
                Your beta trial period is over, thank you for helping us test our product!
              </AlertDescription>
            </Alert>
            
            <div className="space-y-4 text-center">
              <p className="text-muted-foreground">
                We appreciate your participation in our beta program. Your feedback has been invaluable in helping us improve SparkMotion.
              </p>
              
              <div className="space-y-3">
                <Button 
                  onClick={handleContactSupport}
                  className="w-full"
                  size="lg"
                >
                  Contact Support
                </Button>
                
                <Button 
                  onClick={handleLogout}
                  variant="outline"
                  className="w-full"
                  size="lg"
                  disabled={loading}
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  {loading ? "Logging out..." : "Log Out"}
                </Button>
                
                <p className="text-xs text-muted-foreground">
                  Need help? Reach out to our support team for assistance with your account.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default TrialExpired;