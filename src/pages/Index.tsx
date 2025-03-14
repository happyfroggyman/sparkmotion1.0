
import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ChevronRight, CheckCircle, ArrowRightCircle } from 'lucide-react';
import { AuthForms } from '@/components/auth/AuthForms';
import { Card, CardContent } from '@/components/ui/card';
import { AuthPortalType } from '@/types/auth';

const Index = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [showAuth, setShowAuth] = useState(false);
  const [portalType, setPortalType] = useState<AuthPortalType>('default');
  
  // Check for portal switching from sidebar
  useEffect(() => {
    if (location.state?.switchPortal) {
      setPortalType(location.state.portalType);
      setShowAuth(true);
      // Clear the location state to prevent persisting
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);
  
  const handleGetStarted = () => {
    setPortalType('default');
    setShowAuth(true);
  };
  
  const handleStaffLogin = () => {
    setPortalType('staff');
    setShowAuth(true);
  };
  
  const handleParentLogin = () => {
    setPortalType('parent');
    setShowAuth(true);
  };
  
  const handleAuthComplete = () => {
    navigate('/dashboard');
  };
  
  const features = [
    { title: "Class Management", description: "Schedule and organize classes with ease" },
    { title: "Student Tracking", description: "Monitor progress and attendance in real-time" },
    { title: "Payment Processing", description: "Secure and automated billing system" },
    { title: "Performance Analytics", description: "Data-driven insights to grow your business" },
    { title: "Equipment Inventory", description: "Track gym equipment and supplies" },
    { title: "Communication Tools", description: "Stay connected with students and parents" },
  ];
  
  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20">
      {/* Header */}
      <header className="border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-10">
        <div className="container mx-auto flex justify-between items-center p-4">
          <h2 className="text-xl font-bold gym-gradient-text">SparkMotion</h2>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={handleParentLogin}>
              Parent Portal
            </Button>
            <Button variant="ghost" onClick={handleStaffLogin}>
              Staff Portal
            </Button>
            <Button variant="outline" onClick={handleGetStarted}>
              Admin Login
            </Button>
          </div>
        </div>
      </header>
      
      {/* Hero Section */}
      <section className="pt-16 pb-20 px-6 md:px-12 lg:px-20 container mx-auto">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <h1 className="text-5xl md:text-6xl font-bold tracking-tight gym-gradient-text">
              SparkMotion
            </h1>
            <p className="text-3xl font-semibold">
              Gymnastics Class Management Simplified
            </p>
            <p className="text-lg text-muted-foreground">
              The all-in-one platform for gymnastics schools to manage classes, students, 
              staff, and revenue with elegant simplicity and powerful AI assistance.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 pt-4">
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
          </div>
          
          <div className="hidden md:flex justify-center">
            <img
              src="/placeholder.svg"
              alt="Gymnastics Class Management"
              className="rounded-xl shadow-xl w-full max-w-md"
            />
          </div>
        </div>
      </section>
      
      {/* Portal Cards Section */}
      <section className="py-16 px-6 container mx-auto">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold mb-2">Access Portals</h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Dedicated access points for all stakeholders in your gymnastics business
          </p>
        </div>
        
        <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          <Card className="hover:shadow-lg transition-shadow">
            <CardContent className="pt-6 pb-6">
              <div className="text-center space-y-4">
                <div className="inline-flex p-3 rounded-full bg-primary/10 mb-2">
                  <ArrowRightCircle className="h-8 w-8 text-primary" />
                </div>
                <h3 className="text-xl font-semibold">Admin Portal</h3>
                <p className="text-muted-foreground">
                  Complete access to all features for gym owners and administrators
                </p>
                <Button onClick={handleGetStarted} className="w-full">
                  Login as Admin
                </Button>
              </div>
            </CardContent>
          </Card>
          
          <Card className="hover:shadow-lg transition-shadow">
            <CardContent className="pt-6 pb-6">
              <div className="text-center space-y-4">
                <div className="inline-flex p-3 rounded-full bg-primary/10 mb-2">
                  <ArrowRightCircle className="h-8 w-8 text-primary" />
                </div>
                <h3 className="text-xl font-semibold">Staff Portal</h3>
                <p className="text-muted-foreground">
                  For coaches and staff to manage classes, students and track progress
                </p>
                <Button onClick={handleStaffLogin} className="w-full">
                  Login as Staff
                </Button>
              </div>
            </CardContent>
          </Card>
          
          <Card className="hover:shadow-lg transition-shadow">
            <CardContent className="pt-6 pb-6">
              <div className="text-center space-y-4">
                <div className="inline-flex p-3 rounded-full bg-primary/10 mb-2">
                  <ArrowRightCircle className="h-8 w-8 text-primary" />
                </div>
                <h3 className="text-xl font-semibold">Parent Portal</h3>
                <p className="text-muted-foreground">
                  For parents to view schedules, track payments and monitor progress
                </p>
                <Button onClick={handleParentLogin} className="w-full">
                  Login as Parent
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
      
      {/* Stats Section */}
      <section className="bg-muted/50 py-16">
        <div className="container mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-8 text-center max-w-4xl mx-auto">
            <div className="space-y-2">
              <p className="text-4xl font-bold gym-gradient-text">500+</p>
              <p className="text-sm text-muted-foreground font-medium">Gym Partners</p>
            </div>
            <div className="space-y-2">
              <p className="text-4xl font-bold gym-gradient-text">50k+</p>
              <p className="text-sm text-muted-foreground font-medium">Students Managed</p>
            </div>
            <div className="space-y-2">
              <p className="text-4xl font-bold gym-gradient-text">98%</p>
              <p className="text-sm text-muted-foreground font-medium">Satisfaction Rate</p>
            </div>
          </div>
        </div>
      </section>
      
      {/* Features Section */}
      <section className="py-20 px-6 container mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold mb-4">Powerful Features</h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Everything you need to run your gymnastics school efficiently and effectively
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <Card key={index} className="border shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="pt-6">
                <div className="flex items-start gap-3">
                  <CheckCircle className="h-6 w-6 text-primary mt-1 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-lg mb-1">{feature.title}</h3>
                    <p className="text-muted-foreground">{feature.description}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
      
      {/* CTA Section */}
      <section className="gym-gradient-bg text-white py-16 px-6">
        <div className="container mx-auto text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to Transform Your Gym?</h2>
          <p className="text-lg max-w-2xl mx-auto mb-8">
            Join hundreds of gymnastics schools already using SparkMotion to streamline their operations
          </p>
          <Button 
            size="lg" 
            variant="secondary" 
            onClick={handleGetStarted}
            className="bg-white text-primary hover:bg-white/90"
          >
            Start Your Free Trial
          </Button>
        </div>
      </section>
      
      {/* Footer */}
      <footer className="bg-muted/30 py-12 px-6">
        <div className="container mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <p className="text-sm text-muted-foreground">
              © 2023 SparkMotion. All rights reserved.
            </p>
            <div className="flex gap-6 mt-4 md:mt-0">
              <a href="#" className="text-sm text-muted-foreground hover:text-foreground">Privacy Policy</a>
              <a href="#" className="text-sm text-muted-foreground hover:text-foreground">Terms of Service</a>
              <a href="#" className="text-sm text-muted-foreground hover:text-foreground">Contact Us</a>
            </div>
          </div>
        </div>
      </footer>
      
      {/* Slide-in Auth Panel */}
      <div 
        className={`fixed top-0 right-0 h-full w-full md:w-1/3 lg:w-1/4 bg-card shadow-xl transform transition-transform duration-300 ease-in-out z-20 ${
          showAuth ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="w-full h-full flex items-center justify-center p-6">
          <div className="w-full max-w-md">
            <Button 
              variant="ghost" 
              className="absolute top-4 right-4" 
              onClick={() => setShowAuth(false)}
            >
              ✕
            </Button>
            <AuthForms portalType={portalType} onComplete={handleAuthComplete} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;
