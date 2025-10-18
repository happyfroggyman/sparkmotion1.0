import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Helmet } from "react-helmet";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft } from "lucide-react";

export default function PublicParentPortal() {
  const { gymSlug } = useParams<{ gymSlug: string }>();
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
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
      <Helmet>
        <title>{gymData?.name || 'Parent Portal'} | SparkMotion</title>
      </Helmet>

      {/* Back to Home Link */}
      <button
        onClick={handleBackToHome}
        className="mb-8 flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
      >
        <ArrowLeft size={20} />
        <span>Back to Home</span>
      </button>

      {/* Main Card */}
      <Card className="w-full max-w-md">
        <CardHeader className="text-center space-y-2">
          <CardTitle className="text-2xl font-bold">
            Welcome to {gymData?.name || 'SparkMotion'}
          </CardTitle>
          <CardDescription>
            Please select an option to continue.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button
            onClick={handleLogin}
            className="w-full h-12 text-base font-medium bg-gradient-to-r from-purple-600 to-cyan-500 hover:from-purple-700 hover:to-cyan-600 text-white"
          >
            Parent Login
          </Button>
          <Button
            onClick={handleSignup}
            className="w-full h-12 text-base font-medium bg-gradient-to-r from-purple-600 to-cyan-500 hover:from-purple-700 hover:to-cyan-600 text-white"
          >
            Parent Signup
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
