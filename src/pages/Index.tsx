
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ChevronRight } from 'lucide-react';
import { AuthForms } from '@/components/auth/AuthForms';
import { Dialog, DialogContent } from '@/components/ui/dialog';

const Index = () => {
  const navigate = useNavigate();
  const [showAuth, setShowAuth] = useState(false);
  
  const handleGetStarted = () => {
    setShowAuth(true);
  };
  
  const handleAuthComplete = () => {
    navigate('/dashboard');
  };
  
  return (
    <div className="min-h-screen flex flex-col">
      {/* Hero Section */}
      <div className="flex-1 flex flex-col">
        {/* Content */}
        <div className="flex-1 flex flex-col justify-center p-6 md:p-12 lg:p-20">
          <div className="max-w-xl mx-auto">
            <h1 className="text-5xl md:text-6xl font-bold tracking-tight mb-6 gym-gradient-text">
              SparkMotion
            </h1>
            <p className="text-4xl font-semibold mb-4">
              Gymnastics Class Management Simplified
            </p>
            <p className="text-xl text-muted-foreground mb-8">
              The all-in-one platform for gymnastics schools to manage classes, students, 
              staff, and revenue with elegant simplicity and powerful AI assistance.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button 
                size="lg" 
                onClick={handleGetStarted}
                className="text-lg font-medium gym-gradient-bg hover:opacity-90 transition-opacity"
              >
                Get Started
                <ChevronRight className="ml-2 h-5 w-5" />
              </Button>
              <Button 
                size="lg" 
                variant="outline" 
                className="text-lg font-medium"
              >
                View Demo
              </Button>
            </div>
            <div className="mt-12 flex flex-wrap gap-8 text-center justify-between">
              <div>
                <p className="text-3xl font-bold gym-gradient-text">500+</p>
                <p className="text-sm text-muted-foreground">Gym Partners</p>
              </div>
              <div>
                <p className="text-3xl font-bold gym-gradient-text">50k+</p>
                <p className="text-sm text-muted-foreground">Students Managed</p>
              </div>
              <div>
                <p className="text-3xl font-bold gym-gradient-text">98%</p>
                <p className="text-sm text-muted-foreground">Satisfaction Rate</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Auth Forms Dialog for mobile */}
      <Dialog open={showAuth} onOpenChange={setShowAuth}>
        <DialogContent className="sm:max-w-md">
          <AuthForms onComplete={handleAuthComplete} />
        </DialogContent>
      </Dialog>

      {/* Slide-in Auth Panel for desktop */}
      <div 
        className={`fixed top-0 right-0 h-full w-full md:w-1/3 lg:w-1/4 bg-muted shadow-xl transform transition-transform duration-300 ease-in-out z-10 ${
          showAuth ? 'translate-x-0' : 'translate-x-full'
        } md:flex hidden`}
      >
        <div className="w-full h-full flex items-center justify-center p-6">
          <div className="w-full max-w-md">
            <AuthForms onComplete={handleAuthComplete} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;
