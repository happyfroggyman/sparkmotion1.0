import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ChevronRight, CheckCircle, Twitter, Facebook, Instagram, Star, Menu } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { motion } from 'framer-motion';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const Index = () => {
  const navigate = useNavigate();
  
  const handleGetStarted = () => {
    navigate('/admin/signup');
  };

  // Animation variants for fade-in effects
  const fadeInUp = {
    hidden: { opacity: 0, y: 60 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } }
  };

  const staggerContainer = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2,
        delayChildren: 0.1
      }
    }
  };
  
  return (
    <div className="min-h-screen bg-slate-900 text-white">
      {/* Header */}
      <header className="border-b border-slate-700 bg-slate-900/90 backdrop-blur supports-[backdrop-filter]:bg-slate-900/60 sticky top-0 z-10">
        <div className="container mx-auto flex justify-between items-center p-4">
          <div className="flex items-center space-x-2">
            <img 
              src="/lovable-uploads/750f77b5-4eca-4a38-bfcd-c24de506774e.png" 
              alt="SparkMotion Logo" 
              className="w-10 h-10 object-contain"
            />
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
            
            {/* Mobile dropdown menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild className="md:hidden">
                <Button variant="ghost" size="icon" className="text-white hover:bg-slate-800">
                  <Menu className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="bg-slate-800 border-slate-700 text-white">
                <DropdownMenuItem asChild>
                  <a href="#features" className="text-slate-300 hover:text-white transition-colors cursor-pointer">
                    Features
                  </a>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <a href="#about" className="text-slate-300 hover:text-white transition-colors cursor-pointer">
                    About
                  </a>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <a href="#contact" className="text-slate-300 hover:text-white transition-colors cursor-pointer">
                    Contact
                  </a>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>
      
      {/* Hero Section with Enhanced Flame Background */}
      <motion.section 
        className="pt-20 pb-32 px-6 md:px-12 lg:px-20 container mx-auto relative overflow-hidden"
        initial="hidden"
        animate="visible"
        variants={staggerContainer}
      >
        {/* Enhanced Animated Flame Background with Complete Coverage */}
        <div className="absolute inset-0 z-0 w-full h-full">
          {/* Far Left Edge Coverage */}
          <div 
            className="absolute bottom-0 left-0 w-28 h-60 opacity-20 animate-pulse"
            style={{
              background: 'linear-gradient(0deg, rgba(147, 51, 234, 0.4) 0%, rgba(99, 102, 241, 0.3) 50%, rgba(6, 182, 212, 0.2) 100%)',
              borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
              filter: 'blur(18px)',
              animationDelay: '0s',
              animationDuration: '3.2s'
            }}
          />
          <div 
            className="absolute bottom-20 left-0 w-22 h-48 opacity-16 animate-pulse"
            style={{
              background: 'linear-gradient(0deg, rgba(6, 182, 212, 0.35) 0%, rgba(147, 51, 234, 0.25) 100%)',
              borderRadius: '50% 50% 50% 50% / 65% 65% 35% 35%',
              filter: 'blur(14px)',
              animationDelay: '0.8s',
              animationDuration: '2.8s'
            }}
          />
          <div 
            className="absolute top-32 left-0 w-20 h-44 opacity-14 animate-pulse"
            style={{
              background: 'linear-gradient(0deg, rgba(99, 102, 241, 0.3) 0%, rgba(6, 182, 212, 0.2) 100%)',
              borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
              filter: 'blur(10px)',
              animationDelay: '1.5s',
              animationDuration: '3.5s'
            }}
          />
          <div 
            className="absolute top-64 left-0 w-16 h-36 opacity-12 animate-pulse"
            style={{
              background: 'linear-gradient(0deg, rgba(147, 51, 234, 0.28) 0%, rgba(6, 182, 212, 0.18) 100%)',
              borderRadius: '50% 50% 50% 50% / 65% 65% 35% 35%',
              filter: 'blur(8px)',
              animationDelay: '2.2s',
              animationDuration: '2.6s'
            }}
          />

          {/* Far Right Edge Coverage */}
          <div 
            className="absolute bottom-0 right-0 w-32 h-64 opacity-22 animate-pulse"
            style={{
              background: 'linear-gradient(0deg, rgba(99, 102, 241, 0.4) 0%, rgba(147, 51, 234, 0.3) 50%, rgba(6, 182, 212, 0.2) 100%)',
              borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
              filter: 'blur(20px)',
              animationDelay: '0.5s',
              animationDuration: '3.8s'
            }}
          />
          <div 
            className="absolute bottom-24 right-0 w-26 h-52 opacity-18 animate-pulse"
            style={{
              background: 'linear-gradient(0deg, rgba(6, 182, 212, 0.35) 0%, rgba(99, 102, 241, 0.25) 100%)',
              borderRadius: '50% 50% 50% 50% / 70% 70% 30% 30%',
              filter: 'blur(16px)',
              animationDelay: '1.2s',
              animationDuration: '3.2s'
            }}
          />
          <div 
            className="absolute top-28 right-0 w-24 h-48 opacity-15 animate-pulse"
            style={{
              background: 'linear-gradient(0deg, rgba(147, 51, 234, 0.32) 0%, rgba(6, 182, 212, 0.22) 100%)',
              borderRadius: '50% 50% 50% 50% / 65% 65% 35% 35%',
              filter: 'blur(12px)',
              animationDelay: '0.9s',
              animationDuration: '2.9s'
            }}
          />
          <div 
            className="absolute top-56 right-0 w-20 h-40 opacity-13 animate-pulse"
            style={{
              background: 'linear-gradient(0deg, rgba(6, 182, 212, 0.28) 0%, rgba(147, 51, 234, 0.18) 100%)',
              borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
              filter: 'blur(9px)',
              animationDelay: '1.8s',
              animationDuration: '2.7s'
            }}
          />

          {/* Left Side - Bottom Layer Flames */}
          <div 
            className="absolute bottom-0 left-1/4 w-32 h-64 opacity-20 animate-pulse"
            style={{
              background: 'linear-gradient(0deg, rgba(147, 51, 234, 0.4) 0%, rgba(99, 102, 241, 0.3) 50%, rgba(6, 182, 212, 0.2) 100%)',
              borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
              filter: 'blur(20px)',
              animationDelay: '0s',
              animationDuration: '3s'
            }}
          />
          <div 
            className="absolute bottom-0 left-1/6 w-28 h-56 opacity-18 animate-pulse"
            style={{
              background: 'linear-gradient(0deg, rgba(147, 51, 234, 0.4) 0%, rgba(6, 182, 212, 0.25) 100%)',
              borderRadius: '50% 50% 50% 50% / 70% 70% 30% 30%',
              filter: 'blur(14px)',
              animationDelay: '0.3s',
              animationDuration: '3.8s'
            }}
          />
          <div 
            className="absolute bottom-10 left-1/8 w-20 h-40 opacity-15 animate-pulse"
            style={{
              background: 'linear-gradient(0deg, rgba(147, 51, 234, 0.5) 0%, rgba(6, 182, 212, 0.3) 100%)',
              borderRadius: '50% 50% 50% 50% / 70% 70% 30% 30%',
              filter: 'blur(10px)',
              animationDelay: '0.5s',
              animationDuration: '2.5s'
            }}
          />

          {/* Center - Bottom Layer Flames */}
          <div 
            className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-28 h-56 opacity-30 animate-pulse"
            style={{
              background: 'linear-gradient(0deg, rgba(6, 182, 212, 0.4) 0%, rgba(99, 102, 241, 0.3) 50%, rgba(147, 51, 234, 0.2) 100%)',
              borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
              filter: 'blur(15px)',
              animationDelay: '2s',
              animationDuration: '3.5s'
            }}
          />
          <div 
            className="absolute bottom-16 left-2/5 w-24 h-48 opacity-22 animate-pulse"
            style={{
              background: 'linear-gradient(0deg, rgba(99, 102, 241, 0.4) 0%, rgba(147, 51, 234, 0.3) 50%, rgba(6, 182, 212, 0.2) 100%)',
              borderRadius: '50% 50% 50% 50% / 65% 65% 35% 35%',
              filter: 'blur(12px)',
              animationDelay: '1.2s',
              animationDuration: '3.2s'
            }}
          />

          {/* Right Side - Bottom Layer Flames */}
          <div 
            className="absolute bottom-0 right-1/4 w-40 h-72 opacity-25 animate-pulse"
            style={{
              background: 'linear-gradient(0deg, rgba(99, 102, 241, 0.4) 0%, rgba(147, 51, 234, 0.3) 50%, rgba(6, 182, 212, 0.2) 100%)',
              borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
              filter: 'blur(25px)',
              animationDelay: '1s',
              animationDuration: '4s'
            }}
          />
          <div 
            className="absolute bottom-16 right-1/6 w-26 h-52 opacity-16 animate-pulse"
            style={{
              background: 'linear-gradient(0deg, rgba(6, 182, 212, 0.4) 0%, rgba(99, 102, 241, 0.25) 100%)',
              borderRadius: '50% 50% 50% 50% / 70% 70% 30% 30%',
              filter: 'blur(16px)',
              animationDelay: '1.8s',
              animationDuration: '3.4s'
            }}
          />
          <div 
            className="absolute bottom-10 right-1/8 w-24 h-48 opacity-20 animate-pulse"
            style={{
              background: 'linear-gradient(0deg, rgba(6, 182, 212, 0.5) 0%, rgba(99, 102, 241, 0.3) 100%)',
              borderRadius: '50% 50% 50% 50% / 70% 70% 30% 30%',
              filter: 'blur(12px)',
              animationDelay: '1.5s',
              animationDuration: '3s'
            }}
          />

          {/* Middle Layer - Mid Height Flames */}
          <div 
            className="absolute top-1/2 left-1/5 w-20 h-40 opacity-15 animate-pulse"
            style={{
              background: 'linear-gradient(0deg, rgba(147, 51, 234, 0.3) 0%, rgba(6, 182, 212, 0.2) 100%)',
              borderRadius: '50% 50% 50% 50% / 65% 65% 35% 35%',
              filter: 'blur(8px)',
              animationDelay: '0.8s',
              animationDuration: '2.8s'
            }}
          />
          <div 
            className="absolute top-1/2 left-2/5 w-18 h-36 opacity-12 animate-pulse"
            style={{
              background: 'linear-gradient(0deg, rgba(6, 182, 212, 0.3) 0%, rgba(99, 102, 241, 0.2) 100%)',
              borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
              filter: 'blur(10px)',
              animationDelay: '2.1s',
              animationDuration: '2.4s'
            }}
          />
          <div 
            className="absolute top-1/2 left-3/5 w-22 h-44 opacity-14 animate-pulse"
            style={{
              background: 'linear-gradient(0deg, rgba(99, 102, 241, 0.3) 0%, rgba(147, 51, 234, 0.2) 100%)',
              borderRadius: '50% 50% 50% 50% / 65% 65% 35% 35%',
              filter: 'blur(11px)',
              animationDelay: '1.3s',
              animationDuration: '2.9s'
            }}
          />
          <div 
            className="absolute top-1/2 right-1/5 w-24 h-48 opacity-17 animate-pulse"
            style={{
              background: 'linear-gradient(0deg, rgba(6, 182, 212, 0.35) 0%, rgba(147, 51, 234, 0.25) 100%)',
              borderRadius: '50% 50% 50% 50% / 70% 70% 30% 30%',
              filter: 'blur(13px)',
              animationDelay: '0.4s',
              animationDuration: '3.1s'
            }}
          />

          {/* Top Layer - Behind Text Flames */}
          <div 
            className="absolute top-20 left-1/5 w-16 h-32 opacity-12 animate-pulse"
            style={{
              background: 'linear-gradient(0deg, rgba(147, 51, 234, 0.3) 0%, rgba(99, 102, 241, 0.2) 50%, rgba(6, 182, 212, 0.15) 100%)',
              borderRadius: '50% 50% 50% 50% / 65% 65% 35% 35%',
              filter: 'blur(8px)',
              animationDelay: '0.8s',
              animationDuration: '2.8s'
            }}
          />
          <div 
            className="absolute top-24 left-1/3 w-14 h-28 opacity-10 animate-pulse"
            style={{
              background: 'linear-gradient(0deg, rgba(6, 182, 212, 0.25) 0%, rgba(147, 51, 234, 0.15) 100%)',
              borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
              filter: 'blur(5px)',
              animationDelay: '2.5s',
              animationDuration: '2.2s'
            }}
          />
          <div 
            className="absolute top-32 left-1/2 transform -translate-x-1/2 w-20 h-40 opacity-12 animate-pulse"
            style={{
              background: 'linear-gradient(0deg, rgba(147, 51, 234, 0.3) 0%, rgba(99, 102, 241, 0.2) 50%, rgba(6, 182, 212, 0.1) 100%)',
              borderRadius: '50% 50% 50% 50% / 65% 65% 35% 35%',
              filter: 'blur(10px)',
              animationDelay: '0.7s',
              animationDuration: '2.6s'
            }}
          />
          <div 
            className="absolute top-16 right-1/4 w-18 h-36 opacity-10 animate-pulse"
            style={{
              background: 'linear-gradient(0deg, rgba(6, 182, 212, 0.3) 0%, rgba(147, 51, 234, 0.2) 100%)',
              borderRadius: '50% 50% 50% 50% / 65% 65% 35% 35%',
              filter: 'blur(6px)',
              animationDelay: '1.2s',
              animationDuration: '3.2s'
            }}
          />
          <div 
            className="absolute top-32 right-1/6 w-16 h-32 opacity-8 animate-pulse"
            style={{
              background: 'linear-gradient(0deg, rgba(99, 102, 241, 0.25) 0%, rgba(6, 182, 212, 0.15) 100%)',
              borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
              filter: 'blur(5px)',
              animationDelay: '2.5s',
              animationDuration: '2.2s'
            }}
          />
          <div 
            className="absolute top-28 right-1/8 w-20 h-40 opacity-11 animate-pulse"
            style={{
              background: 'linear-gradient(0deg, rgba(147, 51, 234, 0.28) 0%, rgba(6, 182, 212, 0.18) 100%)',
              borderRadius: '50% 50% 50% 50% / 65% 65% 35% 35%',
              filter: 'blur(7px)',
              animationDelay: '1.9s',
              animationDuration: '2.7s'
            }}
          />

          {/* Additional Edge Coverage - Very Far Edges */}
          <div 
            className="absolute bottom-40 left-0 w-24 h-48 opacity-16 animate-pulse"
            style={{
              background: 'linear-gradient(0deg, rgba(99, 102, 241, 0.32) 0%, rgba(147, 51, 234, 0.22) 100%)',
              borderRadius: '50% 50% 50% 50% / 68% 68% 32% 32%',
              filter: 'blur(15px)',
              animationDelay: '0.4s',
              animationDuration: '3.6s'
            }}
          />
          <div 
            className="absolute top-80 left-0 w-18 h-36 opacity-11 animate-pulse"
            style={{
              background: 'linear-gradient(0deg, rgba(6, 182, 212, 0.28) 0%, rgba(99, 102, 241, 0.18) 100%)',
              borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
              filter: 'blur(7px)',
              animationDelay: '2.7s',
              animationDuration: '2.4s'
            }}
          />
          <div 
            className="absolute bottom-48 right-0 w-28 h-56 opacity-18 animate-pulse"
            style={{
              background: 'linear-gradient(0deg, rgba(147, 51, 234, 0.33) 0%, rgba(6, 182, 212, 0.23) 100%)',
              borderRadius: '50% 50% 50% 50% / 66% 66% 34% 34%',
              filter: 'blur(17px)',
              animationDelay: '1.6s',
              animationDuration: '3.4s'
            }}
          />
          <div 
            className="absolute top-72 right-0 w-22 h-44 opacity-13 animate-pulse"
            style={{
              background: 'linear-gradient(0deg, rgba(6, 182, 212, 0.3) 0%, rgba(147, 51, 234, 0.2) 100%)',
              borderRadius: '50% 50% 50% 50% / 65% 65% 35% 35%',
              filter: 'blur(9px)',
              animationDelay: '1.1s',
              animationDuration: '2.8s'
            }}
          />

          {/* Extra Coverage for Complete Background Fill */}
          <div 
            className="absolute top-96 left-1/4 w-16 h-32 opacity-10 animate-pulse"
            style={{
              background: 'linear-gradient(0deg, rgba(6, 182, 212, 0.25) 0%, rgba(147, 51, 234, 0.15) 100%)',
              borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
              filter: 'blur(6px)',
              animationDelay: '1.6s',
              animationDuration: '2.4s'
            }}
          />
          <div 
            className="absolute top-80 right-1/3 w-18 h-36 opacity-12 animate-pulse"
            style={{
              background: 'linear-gradient(0deg, rgba(99, 102, 241, 0.28) 0%, rgba(6, 182, 212, 0.18) 100%)',
              borderRadius: '50% 50% 50% 50% / 65% 65% 35% 35%',
              filter: 'blur(9px)',
              animationDelay: '2.3s',
              animationDuration: '2.7s'
            }}
          />
        </div>

        <div className="flex flex-col items-center text-center relative z-10">
          <motion.div className="space-y-8 max-w-4xl mx-auto" variants={fadeInUp}>
            <h1 className="text-6xl md:text-7xl font-bold tracking-tight">
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400">
                SPARK MOTION
              </span>
            </h1>
            <h2 className="text-4xl md:text-5xl font-bold text-white">
              Transform Your Gym Management Experience Today
            </h2>
            <p className="text-xl text-slate-300 max-w-2xl mx-auto">
              Powerful software to help manage your gymnastics gym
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
          </motion.div>
        </div>
        
        {/* Feature Cards */}
        <motion.div 
          className="grid md:grid-cols-3 gap-6 mt-20 max-w-6xl mx-auto"
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.3 }}
        >
          <motion.div variants={fadeInUp} className="h-full">
            <Card className="bg-slate-800/50 border-slate-700 backdrop-blur h-full min-h-[140px]">
              <CardContent className="p-6 text-center h-full flex flex-col justify-center">
                <h3 className="text-xl font-semibold text-white mb-2">Intelligent Class Management</h3>
                <p className="text-slate-300">Streamline operations with fewer clicks and ease.</p>
              </CardContent>
            </Card>
          </motion.div>
          <motion.div variants={fadeInUp} className="h-full">
            <Card className="bg-slate-800/50 border-slate-700 backdrop-blur h-full min-h-[140px]">
              <CardContent className="p-6 text-center h-full flex flex-col justify-center">
                <h3 className="text-xl font-semibold text-white mb-2">User-Friendly Design</h3>
                <p className="text-slate-300">Enhance customer experience and satisfaction effortlessly.</p>
              </CardContent>
            </Card>
          </motion.div>
          <motion.div variants={fadeInUp} className="h-full">
            <Card className="bg-slate-800/50 border-slate-700 backdrop-blur h-full min-h-[140px]">
              <CardContent className="p-6 text-center h-full flex flex-col justify-start pt-8">
                <h3 className="text-xl font-semibold text-white mb-2">Boost Your Business</h3>
                <p className="text-slate-300">Ignite success in your business today.</p>
              </CardContent>
            </Card>
          </motion.div>
        </motion.div>
      </motion.section>
      
      {/* Success Section - Made taller for full image */}
      <motion.section 
        className="py-32 px-6 bg-gradient-to-r from-slate-800 to-slate-900"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.3 }}
        variants={fadeInUp}
      >
        <div className="container mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <motion.div className="space-y-6" variants={fadeInUp}>
              <h2 className="text-4xl font-bold">
                <span className="text-green-400">Ignite Success with</span>
                <br />
                <span className="text-white">Spark Motion</span>
              </h2>
              <p className="text-slate-300">
                Discover the ultimate gym management software tailored for gymnastics, cheer, and child activity centers, designed to streamline operations and enhance customer experience with our innovative AI-powered solutions.
              </p>
            </motion.div>
            <motion.div className="relative" variants={fadeInUp}>
              <img 
                src="/lovable-uploads/245f37fd-6914-4a99-888c-75f8ffa74abe.png" 
                alt="Dramatic gymnast action with chalk dust" 
                className="w-full h-auto max-h-[80vh] object-contain"
              />
            </motion.div>
          </div>
        </div>
      </motion.section>

      {/* Gym Management Solution */}
      <motion.section 
        className="py-20 px-6 bg-slate-100 text-slate-900"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.3 }}
        variants={staggerContainer}
      >
        <div className="container mx-auto text-center">
          <motion.h2 className="text-4xl font-bold mb-16 text-slate-800" variants={fadeInUp}>
            The Gym Management Solution
          </motion.h2>
          
          <motion.div className="grid md:grid-cols-2 gap-8 max-w-6xl mx-auto" variants={staggerContainer}>
            <motion.div variants={fadeInUp}>
              <Card className="bg-white shadow-lg">
                <CardContent className="p-0">
                  <img 
                    src="/lovable-uploads/f7cceb2b-1049-4e95-9c85-5c6b71a9c1ed.png" 
                    alt="Customer-Friendly Design" 
                    className="w-full h-64 object-cover rounded-t-lg"
                  />
                  <div className="p-6">
                    <h3 className="text-xl font-semibold mb-3">Customer-Friendly Design</h3>
                    <p className="text-slate-600">
                      Say goodbye to complaints and unintelligent designs, and ignite success with our intuitive software solutions.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
            
            <motion.div variants={fadeInUp}>
              <Card className="bg-white shadow-lg">
                <CardContent className="p-0">
                  <img 
                    src="/lovable-uploads/eb00bbf5-9199-4288-ae35-472677902d1b.png" 
                    alt="Intelligent Class Management" 
                    className="w-full h-64 object-cover rounded-t-lg"
                  />
                  <div className="p-6">
                    <h3 className="text-xl font-semibold mb-3">Intelligent Class Management</h3>
                    <p className="text-slate-600">
                      Experience seamless class scheduling and management, reducing clicks and enhancing user experience for your business.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </motion.div>
        </div>
      </motion.section>

      {/* Testimonial Section */}
      <motion.section 
        className="py-20 px-6 bg-slate-900"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.3 }}
        variants={fadeInUp}
      >
        <div className="container mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <motion.div className="relative" variants={fadeInUp}>
              <img 
                src="/lovable-uploads/c37a4ea2-c781-46d2-8c4a-e091323a641f.png" 
                alt="Gym training" 
                className="rounded-lg shadow-2xl w-full h-96 object-cover"
              />
            </motion.div>
            <motion.div className="bg-gradient-to-br from-purple-600 to-blue-600 p-8 rounded-lg" variants={fadeInUp}>
              <div className="flex space-x-1 mb-4">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                ))}
              </div>
              <blockquote className="text-xl text-white mb-6">
                "Spark Motion transformed our gym management, making class 
                scheduling effortless and customer interactions seamless!"
              </blockquote>
              <div className="text-white">
                <div className="font-semibold">Maria S.</div>
              </div>
            </motion.div>
          </div>
        </div>
      </motion.section>

      {/* Footer */}
      <motion.footer 
        className="bg-slate-800 py-12 px-6"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.1 }}
        variants={fadeInUp}
      >
        <div className="container mx-auto">
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <img 
                  src="/lovable-uploads/750f77b5-4eca-4a38-bfcd-c24de506774e.png" 
                  alt="SparkMotion Logo" 
                  className="w-10 h-10 object-contain"
                />
                <h3 className="text-xl font-bold text-white">SparkMotion</h3>
              </div>
              <p className="text-slate-400 text-sm">
                © 2025. All rights reserved
              </p>
            </div>
            
            <div>
              <p className="text-slate-400 text-sm mb-4">
                Get our latest gym management news:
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
          
          <div className="flex flex-col md:flex-row justify-center items-center gap-6 md:gap-8 mt-8 pt-8 border-t border-slate-700">
            <div className="flex items-center space-x-2">
              <img 
                src="/lovable-uploads/750f77b5-4eca-4a38-bfcd-c24de506774e.png" 
                alt="SparkMotion Logo" 
                className="w-12 h-12 md:w-16 md:h-16 object-contain"
              />
              <span className="text-slate-400 text-sm">SPARKMOTION</span>
            </div>
            <div className="text-slate-400 text-sm flex items-center">
              <img 
                src="/lovable-uploads/9f570927-ae1a-419d-89d4-e8724f0f86dc.png" 
                alt="USA Gymnastics" 
                className="h-20 md:h-24"
              />
            </div>
            <div className="text-slate-400 text-sm flex items-center">
              <img 
                src="/lovable-uploads/b61d2c86-e7bd-4ded-8de4-5f7ef610dcc1.png" 
                alt="SafeSport" 
                className="h-12 md:h-16"
              />
            </div>
            <div className="text-slate-400 text-sm flex items-center">
              <img 
                src="/lovable-uploads/f0a88c78-e1bd-43ea-bfd0-73850c765959.png" 
                alt="AI Powered" 
                className="h-12 md:h-16"
              />
            </div>
          </div>
        </div>
      </motion.footer>
    </div>
  );
};

export default Index;
