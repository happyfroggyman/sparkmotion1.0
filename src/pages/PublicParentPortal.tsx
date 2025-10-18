import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Helmet } from "react-helmet";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { LogIn, UserPlus, Calendar, Users, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";

export default function PublicParentPortal() {
  const { gymSlug } = useParams<{ gymSlug: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [gymData, setGymData] = useState<any>(null);
  const [classes, setClasses] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchGymData = async () => {
      if (!gymSlug) return;

      try {
        // Fetch gym info by slug
        const { data: gym, error: gymError } = await supabase
          .from('gyms')
          .select('id, name, slug')
          .eq('slug', gymSlug)
          .maybeSingle();

        if (gymError || !gym) {
          toast({
            title: "Gym Not Found",
            description: "The gym you're looking for doesn't exist.",
            variant: "destructive",
          });
          navigate('/');
          return;
        }

        setGymData(gym);

        // Fetch classes for this gym
        const { data: classesData } = await supabase
          .from('classes')
          .select('id, name, day_of_week, start_time, end_time, price, max_students')
          .eq('gym_id', gym.id)
          .limit(6);

        setClasses(classesData || []);

        // Fetch announcements
        const { data: announcementsData } = await supabase
          .from('announcements')
          .select('id, title, content, publish_date')
          .eq('gym_id', gym.id)
          .eq('is_active', true)
          .order('publish_date', { ascending: false })
          .limit(3);

        setAnnouncements(announcementsData || []);
      } catch (error) {
        console.error('Error fetching gym data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchGymData();
  }, [gymSlug, navigate, toast]);

  const handleLogin = () => {
    navigate(`/${gymSlug}/parent/auth?mode=login`);
  };

  const handleSignup = () => {
    navigate(`/${gymSlug}/parent/auth?mode=signup`);
  };

  const staggerContainer = {
    hidden: { opacity: 1 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.1,
      },
    },
  };

  const fadeInUp = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: [0.4, 0, 0.2, 1] },
    },
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-hero-blue flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-hero-blue">
      <Helmet>
        <title>{gymData?.name || 'Parent Portal'} | SparkMotion</title>
      </Helmet>

      {/* Header */}
      <div className="bg-white/10 backdrop-blur-sm border-b border-white/20">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="text-white font-bold text-2xl">
            {gymData?.name || 'Parent Portal'}
          </div>
          <div className="flex gap-3">
            <Button 
              onClick={handleLogin}
              variant="ghost" 
              className="text-white hover:bg-white/20 flex items-center gap-2"
            >
              <LogIn size={18} />
              Login
            </Button>
            <Button 
              onClick={handleSignup}
              className="bg-hero-red hover:bg-hero-red/90 text-white flex items-center gap-2"
            >
              <UserPlus size={18} />
              Sign Up
            </Button>
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <div className="container mx-auto px-4 py-16 text-center">
        <motion.h1 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-white text-5xl md:text-6xl font-bold mb-6"
        >
          Welcome to {gymData?.name}
        </motion.h1>
        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="text-white/90 text-xl md:text-2xl mb-8 max-w-3xl mx-auto"
        >
          Manage your child's activities, track progress, and stay connected with their journey
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="flex gap-4 justify-center"
        >
          <Button 
            onClick={handleSignup}
            size="lg"
            className="bg-hero-red hover:bg-hero-red/90 text-white text-lg px-8 py-6"
          >
            <UserPlus className="mr-2" size={24} />
            Get Started
          </Button>
          <Button 
            onClick={handleLogin}
            size="lg"
            variant="outline"
            className="bg-white/10 hover:bg-white/20 text-white border-white/30 text-lg px-8 py-6"
          >
            <LogIn className="mr-2" size={24} />
            Sign In
          </Button>
        </motion.div>
      </div>

      {/* Features Grid */}
      <div className="container mx-auto px-4 py-12">
        <motion.div 
          className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16"
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
        >
          <motion.div variants={fadeInUp}>
            <Card className="bg-white/10 backdrop-blur-sm border-white/20 p-8 hover:bg-white/20 transition-all">
              <Calendar className="w-12 h-12 text-white mb-4" />
              <h3 className="text-white text-2xl font-bold mb-3">Easy Enrollment</h3>
              <p className="text-white/80 text-lg">
                Browse and enroll in classes, events, and parties with just a few clicks
              </p>
            </Card>
          </motion.div>

          <motion.div variants={fadeInUp}>
            <Card className="bg-white/10 backdrop-blur-sm border-white/20 p-8 hover:bg-white/20 transition-all">
              <TrendingUp className="w-12 h-12 text-white mb-4" />
              <h3 className="text-white text-2xl font-bold mb-3">Track Progress</h3>
              <p className="text-white/80 text-lg">
                Monitor your child's skill development and view detailed progress reports
              </p>
            </Card>
          </motion.div>

          <motion.div variants={fadeInUp}>
            <Card className="bg-white/10 backdrop-blur-sm border-white/20 p-8 hover:bg-white/20 transition-all">
              <Users className="w-12 h-12 text-white mb-4" />
              <h3 className="text-white text-2xl font-bold mb-3">Manage Everything</h3>
              <p className="text-white/80 text-lg">
                Handle payments, update profiles, and stay informed in one convenient place
              </p>
            </Card>
          </motion.div>
        </motion.div>

        {/* Classes Preview */}
        {classes.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6 }}
            className="mb-16"
          >
            <h2 className="text-white text-3xl font-bold mb-8 text-center">Available Classes</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {classes.map((cls) => (
                <Card key={cls.id} className="bg-white p-6">
                  <h3 className="text-xl font-bold text-gray-900 mb-2">{cls.name}</h3>
                  <p className="text-gray-600 mb-2">
                    {cls.day_of_week && `${cls.day_of_week}s`}
                  </p>
                  {cls.price > 0 && (
                    <p className="text-lg font-semibold text-hero-red">${cls.price}/month</p>
                  )}
                </Card>
              ))}
            </div>
          </motion.div>
        )}

        {/* Announcements */}
        {announcements.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.8 }}
          >
            <h2 className="text-white text-3xl font-bold mb-8 text-center">Latest Updates</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {announcements.map((announcement) => (
                <Card key={announcement.id} className="bg-white p-6">
                  <h3 className="text-lg font-bold text-gray-900 mb-2">{announcement.title}</h3>
                  <p className="text-gray-600 text-sm line-clamp-3">{announcement.content}</p>
                  <p className="text-xs text-gray-400 mt-4">
                    {new Date(announcement.publish_date).toLocaleDateString()}
                  </p>
                </Card>
              ))}
            </div>
          </motion.div>
        )}

        {/* CTA Section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 1 }}
          className="text-center mt-16 bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-12"
        >
          <h2 className="text-white text-3xl font-bold mb-4">Ready to Get Started?</h2>
          <p className="text-white/80 text-xl mb-8">
            Join our community and give your child the best experience
          </p>
          <Button 
            onClick={handleSignup}
            size="lg"
            className="bg-hero-red hover:bg-hero-red/90 text-white text-lg px-12 py-6"
          >
            <UserPlus className="mr-2" size={24} />
            Create Your Account
          </Button>
        </motion.div>
      </div>
    </div>
  );
}
