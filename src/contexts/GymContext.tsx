import React, { createContext, useContext, useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabaseClient';
import { useAuth } from '@/contexts/AuthContext';

interface GymContextType {
  gymSlug: string | null;
  gymId: string | null;
  gymName: string | null;
  loading: boolean;
}

const GymContext = createContext<GymContextType | undefined>(undefined);

export const useGymContext = () => {
  const context = useContext(GymContext);
  if (!context) {
    throw new Error('useGymContext must be used within a GymProvider');
  }
  return context;
};

export const GymProvider = ({ children }: { children: React.ReactNode }) => {
  const { gymSlug } = useParams<{ gymSlug: string }>();
  const [gymId, setGymId] = useState<string | null>(null);
  const [gymName, setGymName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { profile } = useAuth();

  useEffect(() => {
    const fetchGymBySlug = async () => {
      if (!gymSlug) {
        setLoading(false);
        return;
      }

      try {
        const { data: gym, error } = await supabase
          .from('gyms')
          .select('id, name, slug')
          .eq('slug', gymSlug)
          .maybeSingle();

        if (error) {
          console.error('Error fetching gym by slug:', error);
          navigate('/');
          return;
        }

        if (!gym) {
          console.error('No gym found with slug:', gymSlug);
          navigate('/');
          return;
        }

        // Only verify user belongs to this gym if authenticated
        if (profile && profile.gym_id && profile.gym_id !== gym.id) {
          console.error('User does not belong to this gym');
          navigate('/');
          return;
        }

        setGymId(gym.id);
        setGymName(gym.name);
      } catch (err) {
        console.error('Error in gym context:', err);
        navigate('/');
      } finally {
        setLoading(false);
      }
    };

    fetchGymBySlug();
  }, [gymSlug, profile, navigate]);

  return (
    <GymContext.Provider value={{ gymSlug: gymSlug || null, gymId, gymName, loading }}>
      {children}
    </GymContext.Provider>
  );
};
