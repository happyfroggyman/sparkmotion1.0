
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ChevronRight, CheckCircle, Twitter, Facebook, Instagram, Star } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

const Index = () => {
  const navigate = useNavigate();
  
  const handleGetStarted = () => {
    navigate('/admin/auth');
  };
  
  return (
    <div className="min-h-screen bg-slate-900 text-white">
      {/* Header */}
      <header className="border-b border-slate-700 bg-slate-900/90 backdrop-blur supports-[backdrop-filter]:bg-slate-900/60 sticky top-0 z-10">
        <div className="container mx-auto flex justify-between items-center p-4">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
              <div className="w-4 h-4 bg-white rounded-sm"></div>
            </div>
            <h2 className="text-xl font-bold text-white">SparkMotion</h2>
          </div>
          <div className="flex items-center space-x-6">
            <nav className="hidden md:flex space-x-6">
              <a href="#features" className="text-slate-300 hover:text-white transition-colors">Features</a>
              <a href="#about" className="text-slate-300 hover:text-white transition-colors">About</a>
              <a href="#contact" className="text-slate-300 hover:text-white transition-colors">Contact</a>
            </nav>
            <Button variant="ghost" onClick={() => navigate('/auth')} className="text-white hover:bg-slate-800">
              Login
            </Button>
          </div>
        </div>
      </header>
      
      {/* Hero Section */}
      <section className="pt-20 pb-32 px-6 md:px-12 lg:px-20 container mx-auto relative">
        <div className="flex flex-col items-center text-center relative z-10">
          <div className="space-y-8 max-w-4xl mx-auto">
            <h1 className="text-6xl md:text-7xl font-bold tracking-tight">
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400">
                SPARK MOTION
              </span>
            </h1>
            <h2 className="text-4xl md:text-5xl font-bold text-white">
              Transform Your Gym Management Experience Today
            </h2>
            <p className="text-xl text-slate-300 max-w-2xl mx-auto">
              A powerful software program to organize the quality gymnastics
            </p>
            <div className="pt-8">
              <Button 
                size="lg" 
                onClick={handleGetStarted}
                className="text-lg font-medium bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white px-8 py-4 rounded-full"
              >
                Get Started
              </Button>
            </div>
          </div>
        </div>
        
        {/* Feature Cards */}
        <div className="grid md:grid-cols-3 gap-6 mt-20 max-w-6xl mx-auto">
          <Card className="bg-slate-800/50 border-slate-700 backdrop-blur">
            <CardContent className="p-6">
              <h3 className="text-xl font-semibold text-white mb-2">Intelligent Class Management</h3>
              <p className="text-slate-300">24 easy scheduling with the best class scheduling</p>
            </CardContent>
          </Card>
          <Card className="bg-slate-800/50 border-slate-700 backdrop-blur">
            <CardContent className="p-6">
              <h3 className="text-xl font-semibold text-white mb-2">User-Friendly Design</h3>
              <p className="text-slate-300">User-friendly software that makes teaching/organizing simple with AI technology</p>
            </CardContent>
          </Card>
          <Card className="bg-slate-800/50 border-slate-700 backdrop-blur">
            <CardContent className="p-6">
              <h3 className="text-xl font-semibold text-white mb-2">Boost Your Business</h3>
              <p className="text-slate-300">Automate your business daily operations</p>
            </CardContent>
          </Card>
        </div>
      </section>
      
      {/* Success Section */}
      <section className="py-20 px-6 bg-gradient-to-r from-slate-800 to-slate-900">
        <div className="container mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <h2 className="text-4xl font-bold">
                <span className="text-green-400">Ignite Success with</span>
                <br />
                <span className="text-white">Spark Motion</span>
              </h2>
              <p className="text-slate-300">
                Discover the advantages and success to your business and 
                the SPARK by using our powerful gym management tool to streamline 
                the facility. Build trust for your gym business and achieve perfect 
                fitness success.
              </p>
              <div className="flex space-x-8">
                <div>
                  <div className="text-3xl font-bold text-green-400">150+</div>
                  <div className="text-slate-400">Gym Partners</div>
                </div>
                <div>
                  <div className="text-3xl font-bold text-green-400">$1.2M</div>
                  <div className="text-slate-400">Revenue Generated</div>
                </div>
              </div>
            </div>
            <div className="relative">
              <img 
                src="/lovable-uploads/27249377-98a5-4ecb-b0f8-464ab3bd2f3c.png" 
                alt="Gymnastics athlete in action" 
                className="rounded-lg shadow-2xl w-full h-96 object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Gym Management Solution */}
      <section className="py-20 px-6 bg-slate-100 text-slate-900">
        <div className="container mx-auto text-center">
          <h2 className="text-4xl font-bold mb-16 text-slate-800">The Gym Management Solution</h2>
          
          <div className="grid md:grid-cols-2 gap-8 max-w-6xl mx-auto">
            <Card className="bg-white shadow-lg">
              <CardContent className="p-0">
                <img 
                  src="https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" 
                  alt="Customer Friendly Guides" 
                  className="w-full h-64 object-cover rounded-t-lg"
                />
                <div className="p-6">
                  <h3 className="text-xl font-semibold mb-3">Customer Friendly Guides</h3>
                  <p className="text-slate-600">
                    Our dedicated team guides you on program activities like scheduling, 
                    and how to maximize for excellent gym business.
                  </p>
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-white shadow-lg">
              <CardContent className="p-0">
                <img 
                  src="https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" 
                  alt="Intelligent Class Management" 
                  className="w-full h-64 object-cover rounded-t-lg"
                />
                <div className="p-6">
                  <h3 className="text-xl font-semibold mb-3">Intelligent Class Management</h3>
                  <p className="text-slate-600">
                    Powerful gym class organization infrastructure with advanced 
                    management for excellence gym scheduling.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Testimonial Section */}
      <section className="py-20 px-6 bg-slate-900">
        <div className="container mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="relative">
              <img 
                src="https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80" 
                alt="Gym training" 
                className="rounded-lg shadow-2xl w-full h-96 object-cover"
              />
            </div>
            <div className="bg-gradient-to-br from-purple-600 to-blue-600 p-8 rounded-lg">
              <div className="flex space-x-1 mb-4">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                ))}
              </div>
              <blockquote className="text-xl text-white mb-6">
                "Spark Motion transformed how our gym manages gym management. Making class 
                scheduling effortless and questionnaires. Predictable. It's been ideal."
              </blockquote>
              <div className="text-white">
                <div className="font-semibold">Maria S.</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-800 py-12 px-6">
        <div className="container mx-auto">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
                  <div className="w-4 h-4 bg-white rounded-sm"></div>
                </div>
                <h3 className="text-xl font-bold text-white">SparkMotion</h3>
              </div>
              <p className="text-slate-400 text-sm">
                © 2024 SPARK a Notion
              </p>
            </div>
            
            <div>
              <h4 className="text-white font-semibold mb-4">Success</h4>
              <p className="text-slate-400 text-sm">
                Powerful gym management software success
              </p>
            </div>
            
            <div>
              <h4 className="text-white font-semibold mb-4">Newsletter</h4>
              <p className="text-slate-400 text-sm mb-4">
                Get our latest gym management news email tips
              </p>
              <div className="flex">
                <input 
                  type="email" 
                  placeholder="Enter your email" 
                  className="bg-slate-700 border border-slate-600 px-3 py-2 rounded-l text-white text-sm flex-1"
                />
                <Button className="bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded-r text-sm">
                  Subscribe
                </Button>
              </div>
            </div>
            
            <div>
              <h4 className="text-white font-semibold mb-4">Fitness</h4>
              <p className="text-slate-400 text-sm">Quality Gym Business Success</p>
            </div>
          </div>
          
          <div className="flex flex-col md:flex-row justify-between items-center mt-8 pt-8 border-t border-slate-700">
            <div className="flex space-x-4 mb-4 md:mb-0">
              <a href="#" className="text-slate-400 hover:text-white transition-colors">
                <Facebook className="h-5 w-5" />
              </a>
              <a href="#" className="text-slate-400 hover:text-white transition-colors">
                <Instagram className="h-5 w-5" />
              </a>
              <a href="#" className="text-slate-400 hover:text-white transition-colors">
                <Twitter className="h-5 w-5" />
              </a>
            </div>
            <div className="flex gap-6 text-sm text-slate-400">
              <a href="#" className="hover:text-white">Privacy Policy</a>
              <a href="#" className="hover:text-white">Terms of Service</a>
              <a href="#" className="hover:text-white">Contact Us</a>
            </div>
          </div>
          
          <div className="flex justify-center space-x-8 mt-8 pt-8 border-t border-slate-700">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
                <div className="w-4 h-4 bg-white rounded-sm"></div>
              </div>
              <span className="text-slate-400 text-sm">SPARKMOTION</span>
            </div>
            <div className="text-slate-400 text-sm flex items-center">USA Gymnastics</div>
            <div className="text-slate-400 text-sm flex items-center">SAFESPORT</div>
            <div className="text-slate-400 text-sm flex items-center">Background Check</div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
