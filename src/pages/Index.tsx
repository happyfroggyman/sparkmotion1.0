
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ChevronRight, CheckCircle, Twitter, Facebook, Instagram } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Link } from 'react-router-dom';

const Index = () => {
  const navigate = useNavigate();
  
  const handleGetStarted = () => {
    navigate('/admin/auth');
  };
  
  const features = [
    { title: "Multi-Gym Management", description: "Manage multiple locations from one dashboard" },
    { title: "Student Tracking", description: "Monitor progress and attendance in real-time" },
    { title: "Class Scheduling", description: "Organize classes with powerful calendar tools" },
    { title: "Communication Tools", description: "Stay connected with students and parents" },
    { title: "Payment Tracking", description: "Streamline billing with automated invoicing" },
    { title: "Equipment Inventory", description: "Track gym equipment and supplies" },
  ];
  
  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20">
      {/* Header */}
      <header className="border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-10">
        <div className="container mx-auto flex justify-between items-center p-4">
          <h2 className="text-xl font-bold gym-gradient-text">SparkMotion</h2>
          <Button variant="ghost" onClick={() => navigate('/auth')}>
            Login
          </Button>
        </div>
      </header>
      
      {/* Hero Section */}
      <section className="pt-16 pb-20 px-6 md:px-12 lg:px-20 container mx-auto">
        <div className="flex flex-col items-center text-center">
          <div className="space-y-6 max-w-3xl mx-auto">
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
            <div className="flex flex-col sm:flex-row gap-4 pt-4 justify-center">
              <Button 
                size="lg" 
                onClick={handleGetStarted}
                className="text-lg font-medium gym-gradient-bg hover:opacity-90 transition-opacity"
              >
                Start Free Trial
                <ChevronRight className="ml-2 h-5 w-5" />
              </Button>
              <Button 
                size="lg" 
                variant="outline" 
                className="text-lg font-medium"
                onClick={handleGetStarted}
              >
                Free Trial
              </Button>
            </div>
          </div>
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
            Start Your Free Trial Today and join hundreds of gymnastics schools already using SparkMotion to streamline their operations
          </p>
          <Button 
            size="lg" 
            variant="secondary" 
            onClick={handleGetStarted}
            className="bg-white text-primary hover:bg-white/90"
          >
            Sign Up Today
          </Button>
        </div>
      </section>
      
      {/* Footer */}
      <footer className="bg-muted/30 py-12 px-6">
        <div className="container mx-auto">
          <div className="flex flex-col items-center mb-6">
            <div className="flex space-x-4 mb-4">
              <a href="#" className="text-muted-foreground hover:text-primary transition-colors">
                <Twitter className="h-5 w-5" />
              </a>
              <a href="#" className="text-muted-foreground hover:text-primary transition-colors">
                <Facebook className="h-5 w-5" />
              </a>
              <a href="#" className="text-muted-foreground hover:text-primary transition-colors">
                <Instagram className="h-5 w-5" />
              </a>
            </div>
          </div>
          <div className="flex flex-col md:flex-row justify-between items-center">
            <p className="text-sm text-muted-foreground">
              © 2025 SparkMotion. All rights reserved.
            </p>
            <div className="flex gap-6 mt-4 md:mt-0">
              <a href="#" className="text-sm text-muted-foreground hover:text-foreground">Privacy Policy</a>
              <a href="#" className="text-sm text-muted-foreground hover:text-foreground">Terms of Service</a>
              <a href="#" className="text-sm text-muted-foreground hover:text-foreground">Contact Us</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
