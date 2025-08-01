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
        {/* Animated Flame Background */}
        <div className="flame-background">
          <svg
            viewBox="0 0 700 400"
            width="100%"
            height="100%"
            preserveAspectRatio="xMidYMid slice"
            className="absolute inset-0"
          >
            <path
              d="M60.541022,192.774999C21.003392,149.132773,93.618712,74.10143,146.858559,55.491904c25.3958-8.876883,61.369124-18.889738,84.461248-.683004c42.516928,33.522007,12.613092,96.213556-20.419205,126.355089-13.578345,12.390061-44.521289,36.551454-69.610911,27.320018-33.103858-12.180175-16.823018-54.569106-5.568868-73.081053c24.07487-39.600761,95.400244-87.472814,159.641028-71.715053c82.361973,20.202746-34.858651,121.117467,5.568868,152.992112c5.987432,4.720727,20.191563,5.768409,27.844362,5.464007c79.76103-3.172666,61.156692-66.684253,111.37746-71.032049c39.016973-3.377841,25.565954,56.863245,91.886406,71.032049c51.281274,10.955813,113.471303-35.496578,103.024153-72.398049-11.110162-39.243393-64.628714-56.266562-100.239713-19.807016-63.22493,64.731463-24.457648,130.034964-131.796666,180.995126-33.182731,15.753795-73.719869,28.091627-113.23375,30.735022-67.502613,4.515784-159.249621-31.311075-119.730779-89.473065"
              className="flame-path"
              style={{ 
                stroke: 'url(#flame1-stroke)', 
                strokeWidth: 40, 
                strokeLinecap: 'round', 
                strokeDasharray: '0.01 300', 
                animationName: 'flameDash1' 
              }}
            />
            <path
              d="M548.836753,44.624992c26.916212-47.425639,99.388234-12.558714,103.049491,22.466344c3.251243,31.102646-70.55417,52.435347-66.826483,90.839065.879618,9.062024,10.329678,16.183054,16.706615,23.222019c22.659712,25.01212,36.15069,53.012162,25.059934,83.326063-6.256675,17.101086-71.228523,57.873574-88.173827,41.663027-16.765407-16.038445,14.01447-20.909212,28.772513-18.441016c44.400398,7.42573,39.199862,48.178358,11.137747,65.568042-18.861882,11.68843-40.657433,17.627774-64.970182,18.441016-12.759071.426775-28.762073.008452-38.05397-7.513002-14.587089-11.807732-11.245004-34.497301-15.778476-49.176038-8.945896-28.965543-56.379513-49.881526-94.670845-41.663027-50.048296,10.741896-52.094214,78.458176-20.419205,101.76707c15.367315,11.308446,43.972474,9.148501,51.048007-7.513002c2.032339-4.785771-3.04294-10.393113-5.568868-14.343009-15.043565-23.524194-33.730117-41.728469-71.467212-43.712031-33.131218-1.741464-71.203717,3.688551-103.024153,10.24501-46.009639,9.480073-118.415138,48.817966-164.281757,18.441016-30.66551-20.309424,12.75807-68.343305,39.91026-79.911059c32.212799-13.723741,72.026579-3.504685,106.736732-6.147003c52.230596-3.976064,154.450764-47.459715,159.641028-89.473065c2.788051-22.568321-26.790438-36.532239-53.832435-40.297027-66.712859-9.287755-138.894203-1.825607-204.192017-19.124012-38.477878-10.193385-22.449204-66.152738,9.281458-77.179052C202.82374,-6.519584,308.91142,55.028095,392.933642,79.385358c32.624072,9.457415,97.636197-12.294022,85.5703-86.837121"
              className="flame-path"
              style={{ 
                stroke: 'url(#flame2-stroke)', 
                strokeWidth: 2, 
                strokeLinecap: 'round', 
                strokeDasharray: '0.01 72', 
                animationName: 'flameDash2' 
              }}
            />
            <path
              d="M24.64077,109.435733c9.77732-43.169398,95.29382-75.504329,126.227798-37.565028c28.480004,34.929606-79.556979,105.03965-48.263567,133.185096c9.979064,8.975215,99.164752-4.578146,116.018189-5.464007c93.293239-4.903741,184.235846,9.270784,259.880752,51.908037c26.810744,15.111878,73.176735,45.294034,53.832447,73.764048-7.509408,11.051993-27.178976,16.53514-41.766549,20.490012-72.26474,19.591865-195.886634,17.364906-222.754932-49.859033-8.777012-21.959907-7.219284-41.875131,11.137747-60.787039c36.960368-38.077569,109.24079-44.427048,143.862563-82.643059c45.553107-50.282182-10.10387-104.320783-87.245677-99.718067-42.685767,2.546875-79.978052,61.797144-30.628802,76.496056c68.896959,20.521288,142.09535-9.350216,213.473474,30.735022c43.562291,24.464147,12.890189,75.964408,54.760586,100.401071c23.011575,13.43016,92.927235,11.470796,80.748659,45.07803-20.769684,57.314699-107.56676,28.154064-159.641028,20.490012-63.418102-9.333576-87.982399-26.344666-135.509244-55.32304-16.857656-10.278555-35.484888-18.599492-51.048007-30.052018-14.029983-10.324335-24.884098-23.547639-42.694699-30.735022-32.915602-13.282934-81.457256-4.09275-112.305611,8.87901-107.102691,45.03677-54.968135,97.087033,39.91026,113.37808c52.629079,9.03665,163.631469-6.14701,185.91444,89.462991"
              className="flame-path"
              style={{ 
                stroke: 'url(#flame3-stroke)', 
                strokeWidth: 20, 
                strokeLinecap: 'round', 
                strokeDasharray: '0.01 500', 
                animationName: 'flameDash3' 
              }}
            />
            <path
              d="M26.29082,129.844858c0-15.465818,7.021983-31.880026,10.209597-47.127034c3.675859-17.58235-1.283208-51.871363,15.778476-65.56805c7.254969-5.824098,10.187693-4.438835,21.347344-4.781003c44.095413-1.352034,75.299062,40.167369,79.82052,67.617046c1.684616,10.227286-7.824934,56.033877,0,59.421039c46.395702,20.083237,166.202722-38.329998,186.557251,28.003022c16.764631,54.633952-138.807219,98.865783-184.700962,120.891082-12.842152,6.163195-58.920516,25.248961-51.048007,41.663027c12.518042,26.099919,135.02659,10.700867,161.497328.683004c11.657414-4.411755,21.731033-12.191202,30.628802-19.124012c4.358671-3.39612,8.747459-6.772835,12.994036-10.24501c1.034833-.846116,2.481064-3.848227,2.78444-2.731999c2.48778,9.153485-67.929412,74.694531-32.485091,79.911059c27.169751,3.998715,71.619907-44.941691,80.748659-56.006036c41.237613-49.981299,50.820725-106.474792,80.748659-159.139115c9.536583-16.781576,28.861241-53.792314,57.545025-59.421039c39.209864-7.694294,46.88703,27.19233,50.119857,47.81003c2.460285,15.690696,3.503162,32.738444,1.856289,48.493034-2.884946,27.598558-40.408551,109.494404-6.497018,129.770093c12.529584,7.491428,29.336909,7.793429,44.550989,6.147003c65.550531-7.093686,40.139814-69.395391,71.467201-99.035071c10.725607-10.147787,32.654965,15.333999,24.131784,34.150025"
              className="flame-path"
              style={{ 
                stroke: 'url(#flame4-stroke)', 
                strokeWidth: 4, 
                strokeLinecap: 'round', 
                strokeDasharray: '0.01 72', 
                animationName: 'flameDash4' 
              }}
            />
            <defs>
              <linearGradient id="flame1-stroke" x1="0" y1="0.5" x2="1" y2="0.5">
                <stop offset="0%" stopColor="#0036a4" />
                <stop offset="49%" stopColor="#6a2364" />
                <stop offset="100%" stopColor="#4cceff" />
              </linearGradient>
              <linearGradient id="flame2-stroke" x1="0" y1="0.5" x2="1" y2="0.5">
                <stop offset="0%" stopColor="#fff" />
                <stop offset="48%" stopColor="#359fad" />
                <stop offset="100%" stopColor="#fff" />
              </linearGradient>
              <linearGradient id="flame3-stroke" x1="0" y1="0.5" x2="1" y2="0.5">
                <stop offset="0%" stopColor="#ae3bd4" />
                <stop offset="48%" stopColor="#2bc4c3" />
                <stop offset="100%" stopColor="#ff00f6" />
              </linearGradient>
              <radialGradient id="flame4-stroke" cx="0" cy="0" r="0.5">
                <stop offset="0%" stopColor="rgba(34,56,133,0.52)" />
                <stop offset="100%" stopColor="rgba(255,176,195,0.77)" />
              </radialGradient>
            </defs>
          </svg>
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
