import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Helmet } from "react-helmet";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft } from "lucide-react";
import { useGymBranding } from "@/hooks/useGymBranding";
import sparkmotionLogo from "@/assets/sparkmotion-logo.png";

export default function PublicParentPortal() {
  const { gymSlug } = useParams<{ gymSlug: string }>();
  
  // Apply custom branding for this gym
  const { gymDetails, branding, isLoading: brandingLoading } = useGymBranding(gymSlug);
  
  const navigate = useNavigate();
  const { toast } = useToast();
  const [gymData, setGymData] = useState<any>(null);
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
      } catch (error) {
        console.error('Error fetching gym data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchGymData();
  }, [gymSlug, navigate, toast]);

  const isPortalSubdomain = window.location.hostname.startsWith('portal.');

  const handleLogin = () => {
    if (isPortalSubdomain) {
      navigate(`/${gymSlug}/auth`);
    } else {
      navigate(`/${gymSlug}/parent/auth`);
    }
  };

  const handleSignup = () => {
    navigate(`/parent-signup/${gymData?.code}`);
  };
  
  const handleBackToHome = () => {
    if (isPortalSubdomain) {
      window.location.href = 'https://sparkmotion.io';
    } else {
      navigate('/');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-600 text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div 
      className="min-h-screen"
      style={{
        ...(branding?.primary_color ? {
          backgroundColor: branding.primary_color,
        } : {
          background: 'linear-gradient(to bottom right, hsl(var(--primary) / 0.1), hsl(var(--background)), hsl(var(--secondary) / 0.1))'
        }),
        ...(branding?.background_image_url && {
          backgroundImage: `url(${branding.background_image_url})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundAttachment: 'fixed',
        }),
      }}
    >
      <Helmet>
        <title>{gymData?.name || 'Parent Portal'} | SparkMotion</title>
      </Helmet>

      {/* Hero Section */}
      <div 
        className="text-white py-8 px-4 text-center"
        style={{
          ...(branding?.secondary_color ? {
            backgroundColor: branding.secondary_color,
          } : {
            backgroundColor: 'hsl(var(--primary))'
          }),
        }}
      >
        <div className="flex justify-center mb-3">
          <img 
            src={branding?.logo_url || sparkmotionLogo} 
            alt="Gym Logo" 
            className="h-16 w-16 rounded-full object-cover border-2 border-white/30 shadow-lg"
          />
        </div>
        <h1 className="text-3xl font-bold mb-2">{gymData?.name || 'SparkMotion'}</h1>
        <p className="text-xl italic opacity-90">How may we assist you?</p>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        {/* Primary Actions Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          {/* Browse Classes Card */}
          <Card 
            className="overflow-hidden cursor-pointer hover:shadow-lg transition-all group"
            onClick={() => navigate(`/${gymSlug}/classes`)}
          >
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Browse Classes</CardTitle>
            </CardHeader>
            <CardContent 
              className="text-white p-6 flex flex-col items-center justify-center min-h-[120px]"
              style={{
                backgroundColor: branding?.mobile_color || 'hsl(var(--destructive))'
              }}
            >
              <svg className="w-12 h-12 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              <p className="text-sm text-center">Find and Enroll in Classes and Activities</p>
            </CardContent>
          </Card>

          {/* My Account Card */}
          <Card 
            className="overflow-hidden cursor-pointer hover:shadow-lg transition-all group"
            onClick={handleLogin}
          >
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">My Account</CardTitle>
            </CardHeader>
            <CardContent 
              className="text-white p-6 flex flex-col items-center justify-center min-h-[120px]"
              style={{
                backgroundColor: branding?.mobile_color || 'hsl(var(--destructive))'
              }}
            >
              <svg className="w-12 h-12 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <p className="text-sm text-center">Pay and Manage your account</p>
            </CardContent>
          </Card>
        </div>

        {/* Secondary Actions Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Create Account Card */}
          <Card 
            className="overflow-hidden cursor-pointer hover:shadow-lg transition-all group"
            onClick={handleSignup}
          >
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Create Account</CardTitle>
            </CardHeader>
            <CardContent 
              className="text-white p-6 flex flex-col items-center justify-center min-h-[100px]"
              style={{
                backgroundColor: branding?.mobile_color || 'hsl(var(--destructive))'
              }}
            >
              <svg className="w-10 h-10 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              </svg>
            </CardContent>
          </Card>

          {/* Log In Card */}
          <Card 
            className="overflow-hidden cursor-pointer hover:shadow-lg transition-all group"
            onClick={handleLogin}
          >
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Log In</CardTitle>
            </CardHeader>
            <CardContent 
              className="text-white p-6 flex flex-col items-center justify-center min-h-[100px]"
              style={{
                backgroundColor: branding?.mobile_color || 'hsl(var(--destructive))'
              }}
            >
              <svg className="w-10 h-10 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </CardContent>
          </Card>

          {/* Welcome Info Card */}
          <Card 
            className="overflow-hidden cursor-pointer hover:shadow-lg transition-all group"
            onClick={handleBackToHome}
          >
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Welcome Info</CardTitle>
            </CardHeader>
            <CardContent 
              className="text-white p-6 flex flex-col items-center justify-center min-h-[100px]"
              style={{
                backgroundColor: branding?.mobile_color || 'hsl(var(--destructive))'
              }}
            >
              <svg className="w-10 h-10 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </CardContent>
          </Card>

          {/* Find the Right Class Card */}
          <Card 
            className="overflow-hidden cursor-pointer hover:shadow-lg transition-all group"
            onClick={() => navigate(`/${gymSlug}/classes`)}
          >
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Find the Right Class</CardTitle>
            </CardHeader>
            <CardContent 
              className="text-white p-6 flex flex-col items-center justify-center min-h-[100px]"
              style={{
                backgroundColor: branding?.mobile_color || 'hsl(var(--destructive))'
              }}
            >
              <svg className="w-10 h-10 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
