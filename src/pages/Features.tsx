import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  MessageSquare, 
  Calendar, 
  BarChart3, 
  CreditCard, 
  Star, 
  Users, 
  Clock, 
  Shield,
  Smartphone,
  ChartLine,
  Settings,
  ArrowLeft
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Features = () => {
  const navigate = useNavigate();

  const fadeInUp = {
    hidden: { opacity: 0, y: 60 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } }
  };

  const staggerContainer = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
        delayChildren: 0.1
      }
    }
  };

  const features = [
    {
      title: "AI Chat System",
      description: "Real-time communication with staff, parents, and students. Powered by intelligent chatbots for instant support and seamless messaging.",
      icon: MessageSquare,
      gradient: "from-blue-500 to-purple-600",
      benefits: ["24/7 automated support", "Multi-language translation", "Smart notifications"]
    },
    {
      title: "Staff Scheduling",
      description: "Efficiently manage staff schedules, availability, and substitute requests with our intelligent scheduling system.",
      icon: Calendar,
      gradient: "from-green-500 to-blue-500",
      benefits: ["Automated conflict detection", "Mobile staff access", "Time-off management"]
    },
    {
      title: "Enrollment Reports",
      description: "Detailed analytics on class distributions, student enrollment trends, and comprehensive performance metrics.",
      icon: BarChart3,
      gradient: "from-purple-500 to-pink-500",
      benefits: ["Real-time analytics", "Custom report generation", "Trend forecasting"]
    },
    {
      title: "Subscription Management",
      description: "Track and manage subscription plans, billing cycles, and payment processing with integrated financial tools.",
      icon: CreditCard,
      gradient: "from-orange-500 to-red-500",
      benefits: ["Automated billing", "Payment reminders", "Revenue tracking"]
    },
    {
      title: "Beta Trial Benefits",
      description: "Exclusive access to cutting-edge features, priority support, and special pricing for early adopters.",
      icon: Star,
      gradient: "from-yellow-500 to-orange-500",
      benefits: ["Early feature access", "Dedicated support", "Special pricing"]
    },
    {
      title: "Student Management",
      description: "Comprehensive student profiles, progress tracking, and parent communication tools in one centralized platform.",
      icon: Users,
      gradient: "from-teal-500 to-green-500",
      benefits: ["Digital profiles", "Progress photos", "Parent updates"]
    },
    {
      title: "Time Tracking",
      description: "Advanced time clock features for staff with GPS verification, break tracking, and payroll integration.",
      icon: Clock,
      gradient: "from-indigo-500 to-blue-500",
      benefits: ["GPS verification", "Overtime alerts", "Payroll integration"]
    },
    {
      title: "Security & Safety",
      description: "Industry-leading security measures, background checks integration, and SafeSport compliance tools.",
      icon: Shield,
      gradient: "from-red-500 to-pink-500",
      benefits: ["Data encryption", "SafeSport compliance", "Secure access controls"]
    },
    {
      title: "Mobile App",
      description: "Full-featured mobile applications for staff and parents with offline capabilities and push notifications.",
      icon: Smartphone,
      gradient: "from-cyan-500 to-blue-500",
      benefits: ["Offline access", "Push notifications", "Cross-platform sync"]
    }
  ];

  return (
    <div className="min-h-screen bg-slate-900 text-white">
      {/* Header */}
      <header className="border-b border-slate-700 bg-slate-900/90 backdrop-blur supports-[backdrop-filter]:bg-slate-900/60 sticky top-0 z-10">
        <div className="container mx-auto flex justify-between items-center p-4">
          <div className="flex items-center space-x-4">
            <Button 
              variant="ghost" 
              onClick={() => navigate('/')}
              className="text-white hover:bg-slate-800"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Home
            </Button>
            <div className="flex items-center space-x-2">
              <img 
                src="/lovable-uploads/750f77b5-4eca-4a38-bfcd-c24de506774e.png" 
                alt="SparkMotion Logo" 
                className="w-10 h-10 object-contain"
              />
              <h2 className="text-xl font-bold text-white">SparkMotion</h2>
            </div>
          </div>
          <Button variant="ghost" onClick={() => navigate('/auth')} className="text-white hover:bg-slate-800">
            Login
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <motion.section 
        className="pt-20 pb-16 px-6 container mx-auto text-center"
        initial="hidden"
        animate="visible"
        variants={fadeInUp}
      >
        <h1 className="text-5xl md:text-6xl font-bold mb-6">
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400">
            Powerful Features
          </span>
        </h1>
        <p className="text-xl text-slate-300 max-w-3xl mx-auto">
          Discover the comprehensive suite of tools designed to revolutionize gym management 
          and enhance your business operations with cutting-edge technology.
        </p>
      </motion.section>

      {/* Features Grid */}
      <motion.section 
        className="px-6 pb-20 container mx-auto"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.1 }}
        variants={staggerContainer}
      >
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-7xl mx-auto">
          {features.map((feature, index) => {
            const IconComponent = feature.icon;
            return (
              <motion.div key={index} variants={fadeInUp}>
                <Card className="bg-slate-800/50 border-slate-700 backdrop-blur h-full hover:bg-slate-800/70 transition-all duration-300 group">
                  <CardHeader className="pb-4">
                    <div className={`w-12 h-12 rounded-lg bg-gradient-to-r ${feature.gradient} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
                      <IconComponent className="h-6 w-6 text-white" />
                    </div>
                    <CardTitle className="text-xl text-white mb-2">
                      {feature.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-slate-300 leading-relaxed">
                      {feature.description}
                    </p>
                    <div className="space-y-2">
                      {feature.benefits.map((benefit, benefitIndex) => (
                        <div key={benefitIndex} className="flex items-center space-x-2 text-sm text-slate-400">
                          <div className="w-1.5 h-1.5 rounded-full bg-gradient-to-r from-purple-400 to-blue-400"></div>
                          <span>{benefit}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </motion.section>

      {/* CTA Section */}
      <motion.section 
        className="py-20 px-6 bg-gradient-to-r from-slate-800 to-slate-900"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.3 }}
        variants={fadeInUp}
      >
        <div className="container mx-auto text-center">
          <h2 className="text-4xl font-bold mb-6 text-white">
            Ready to Transform Your Gym?
          </h2>
          <p className="text-xl text-slate-300 mb-8 max-w-2xl mx-auto">
            Join hundreds of gyms already using SparkMotion to streamline operations 
            and deliver exceptional experiences to their members.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button 
              size="lg" 
              onClick={() => navigate('/admin/signup')}
              className="text-lg font-medium bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white px-8 py-4 rounded-full"
            >
              Start Free Trial
            </Button>
            <Button 
              size="lg" 
              variant="outline"
              onClick={() => navigate('/auth')}
              className="text-lg font-medium border-2 border-purple-500 text-purple-400 hover:bg-purple-500 hover:text-white px-8 py-4 rounded-full"
            >
              View Demo
            </Button>
          </div>
        </div>
      </motion.section>

      {/* Footer */}
      <footer className="bg-slate-800 py-12 px-6">
        <div className="container mx-auto text-center">
          <div className="flex items-center justify-center space-x-2 mb-4">
            <img 
              src="/lovable-uploads/750f77b5-4eca-4a38-bfcd-c24de506774e.png" 
              alt="SparkMotion Logo" 
              className="w-10 h-10 object-contain"
            />
            <h3 className="text-xl font-bold text-white">SparkMotion</h3>
          </div>
          <p className="text-slate-400 text-sm">
            © 2025 SparkMotion. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Features;