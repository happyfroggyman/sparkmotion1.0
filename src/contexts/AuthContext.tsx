
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Session, User } from '@supabase/supabase-js';
import { useToast } from '@/hooks/use-toast';
import { User as AppUser, Gym, UserRole } from '@/types/supabase';

// Define types for user profile and authentication context
interface UserProfile {
  id: string;
  first_name: string | null;
  last_name: string | null;
  role: UserRole | null;
  avatar_url: string | null;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  session: Session | null;
  gymData: { id: string; name: string } | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (email: string, password: string, userData: { first_name: string; last_name: string }) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

// Create authentication context
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Custom hook to use authentication context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [gymData, setGymData] = useState<{ id: string; name: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [initialized, setInitialized] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    // Initial state check for debugging
    console.log('AuthProvider mounted, loading state:', loading);
    
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state changed:', event, session?.user?.id || 'No session');
        setSession(session);
        setUser(session?.user ?? null);

        if (session?.user) {
          // Use setTimeout to avoid potential deadlocks
          setTimeout(async () => {
            await fetchUserProfile(session.user.id);
          }, 0);
        } else {
          setProfile(null);
          setGymData(null);
        }
      }
    );

    // THEN check for existing session
    const initializeAuth = async () => {
      try {
        // Set initialized flag to prevent unnecessary re-renders
        if (initialized) return;
        
        const { data: { session } } = await supabase.auth.getSession();
        console.log('Initial session check:', session?.user?.id || 'No session');
        setSession(session);
        setUser(session?.user ?? null);
        
        if (session?.user) {
          await fetchUserProfile(session.user.id);
        }
      } catch (error) {
        console.error('Error initializing auth:', error);
      } finally {
        setLoading(false);
        setInitialized(true);
      }
    };

    // Set a timeout to prevent getting stuck in loading state
    const loadingTimeout = setTimeout(() => {
      if (loading) {
        console.warn('Auth loading state timed out after 5s, forcing loading to false');
        setLoading(false);
      }
    }, 5000);

    initializeAuth();

    return () => {
      subscription.unsubscribe();
      clearTimeout(loadingTimeout);
    };
  }, []);

  const fetchUserProfile = async (userId: string, retries = 3, delay = 1000) => {
    try {
      // Add an initial delay to ensure database operations are complete
      console.log('Adding initial delay before fetching user profile...');
      await new Promise(resolve => setTimeout(resolve, 2000)); // 2-second initial delay

      // Try to fetch user profile with retries
      for (let attempt = 1; attempt <= retries; attempt++) {
        try {
          console.log(`Fetching user profile, attempt ${attempt} of ${retries}`);
          
          // Fetch user profile data
          const { data: userData, error: userError } = await supabase
            .from('users')
            .select('*')
            .eq('id', userId)
            .single();

          if (userError) {
            if (userError.code === 'PGRST116' && attempt < retries) {
              // No results found, but we still have retries left
              console.log(`User profile not found on attempt ${attempt}, retrying in ${delay}ms...`);
              await new Promise(resolve => setTimeout(resolve, delay));
              continue;
            }
            
            throw userError;
          }

          setProfile({
            id: userData.id,
            first_name: userData.first_name,
            last_name: userData.last_name,
            role: userData.role,
            avatar_url: null // This field isn't in your schema but kept for compatibility
          });

          // If user has a gym, fetch the gym data
          if (userData.gym_id) {
            const { data: gymData, error: gymError } = await supabase
              .from('gyms')
              .select('id, name')
              .eq('id', userData.gym_id)
              .single();

            if (gymError) throw gymError;
            
            setGymData({
              id: gymData.id,
              name: gymData.name
            });
          }
          
          // Successfully fetched the profile, no need for more retries
          return;
        } catch (error) {
          console.error(`Error fetching user profile on attempt ${attempt}:`, error);
          if (attempt === retries) {
            // This was our last attempt
            throw error;
          }
          // Increase delay with each retry using exponential backoff
          await new Promise(resolve => setTimeout(resolve, delay * attempt));
        }
      }
    } catch (error) {
      console.error('Error fetching user profile after all retries:', error);
      // Don't clear the profile state here, as we want to keep the user
      // authenticated even if we can't fetch their profile
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;
      
      return { success: true };
    } catch (error: any) {
      console.error('Error signing in:', error.message);
      return { 
        success: false, 
        error: error.message 
      };
    }
  };

  const signUp = async (email: string, password: string, userData: { first_name: string; last_name: string }) => {
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: userData,
        },
      });

      if (error) throw error;

      toast({
        title: 'Account created',
        description: 'Please check your email to verify your account',
      });
      
      return { success: true };
    } catch (error: any) {
      console.error('Error signing up:', error.message);
      return { 
        success: false, 
        error: error.message 
      };
    }
  };

  const signOut = async () => {
    console.log('Signing out user');
    try {
      // First, clear local state before calling supabase.auth.signOut()
      // This ensures UI is updated even if network call hangs
      setUser(null);
      setProfile(null);
      setGymData(null);
      setSession(null);
      
      // Set a timeout for the signOut request
      const signOutPromise = supabase.auth.signOut();
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Sign out request timed out')), 5000);
      });
      
      try {
        // Use Promise.race to prevent hanging
        await Promise.race([signOutPromise, timeoutPromise]);
        console.log('User signed out successfully from Supabase');
      } catch (timeoutError) {
        // If signOut times out, log it but continue execution
        // We've already cleared local state, so UI should update correctly
        console.warn('Supabase signOut timed out, but local state was cleared:', timeoutError);
      }
      
      // Verify session was actually cleared
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        console.warn('Session still exists after signOut!', data.session);
        
        // Try a more aggressive approach by removing token directly
        try {
          localStorage.removeItem('supabase.auth.token');
          console.log('Forcefully removed auth token from localStorage');
        } catch (e) {
          console.error('Failed to remove auth token from localStorage:', e);
        }
      } else {
        console.log('Session successfully cleared confirmed');
      }
      
      // No navigation here - component will handle navigation
      return;
    } catch (error) {
      console.error('Error in signOut function:', error);
      // Re-throw the error for the component to handle
      throw error;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        session,
        gymData,
        loading,
        signIn,
        signUp,
        signOut,
        refreshProfile: () => user && fetchUserProfile(user.id),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
