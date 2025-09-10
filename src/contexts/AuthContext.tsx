import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { getSupabase } from '@/lib/supabaseClient';
import { Session, User } from '@supabase/supabase-js';
import { useToast } from '@/hooks/use-toast';
import { User as AppUser, Gym, UserRole } from '@/types/supabase';

const supabase = getSupabase();

interface UserProfile {
  id: string;
  first_name: string | null;
  last_name: string | null;
  role: UserRole | null;
  avatar_url: string | null;
  gym_id?: string;
  is_new_user?: boolean;
}

interface GymData {
  id: string;
  name: string;
  code?: string;
  parent_signup_code?: string;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  session: Session | null;
  gymData: GymData | null;
  loading: boolean;
  showTutorial: boolean;
  setShowTutorial: (show: boolean) => void;
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (email: string, password: string, userData: { first_name: string; last_name: string; gymName?: string }) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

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
  const [gymData, setGymData] = useState<GymData | null>(null);
  const [loading, setLoading] = useState(true);
  const [initialized, setInitialized] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [isSigningUp, setIsSigningUp] = useState(false);
  
  const navigate = useNavigate();
  const { toast } = useToast();
  const abortControllerRef = useRef<AbortController | null>(null);
  const isProcessingRef = useRef(false);

  // Simplified profile fetching without complex retry logic
  const fetchUserProfile = useCallback(async (userId: string, signal?: AbortSignal) => {
    if (isProcessingRef.current) {
      console.log('Profile fetch already in progress, skipping...');
      return;
    }

    isProcessingRef.current = true;
    
    try {
      console.log('Fetching user profile for:', userId);
      
      // Get user metadata immediately for quick profile setup
      const { data: sessionData } = await supabase.auth.getSession();
      const userMetadata = sessionData.session?.user?.user_metadata;
      
      if (userMetadata && !signal?.aborted) {
        const quickProfile = {
          id: userId,
          first_name: userMetadata.first_name || '',
          last_name: userMetadata.last_name || '',
          role: userMetadata.role || 'parent',
          avatar_url: null,
          gym_id: userMetadata.gym_id,
          is_new_user: false
        };
        
        console.log('Setting quick profile from metadata:', quickProfile);
        setProfile(quickProfile);
        setLoading(false);
        
        // Fetch gym data if we have gym_id
        if (userMetadata.gym_id && !signal?.aborted) {
          fetchGymData(userMetadata.gym_id, signal);
        }
      }

      // Try to enhance with database data (single attempt, no complex retries)
      if (!signal?.aborted) {
        const { data: userData, error } = await supabase
          .from('users')
          .select('*, is_new_user')
          .eq('id', userId)
          .maybeSingle();

        if (!error && userData && !signal?.aborted) {
          const enhancedProfile = {
            id: userData.id,
            first_name: userData.first_name,
            last_name: userData.last_name,
            role: userData.role,
            avatar_url: null,
            gym_id: userData.gym_id || userMetadata?.gym_id,
            is_new_user: userData.is_new_user
          };
          
          console.log('Enhanced profile with database data:', enhancedProfile);
          setProfile(enhancedProfile);
          
          // Fetch gym data if not already fetched
          if (enhancedProfile.gym_id && !gymData && !signal?.aborted) {
            fetchGymData(enhancedProfile.gym_id, signal);
          }
        } else if (error) {
          console.warn('Failed to fetch user profile from database:', error);
          // Keep the metadata-based profile
        }
      }
    } catch (error) {
      console.error('Error fetching user profile:', error);
      if (!signal?.aborted) {
        toast({
          variant: 'destructive',
          title: 'Profile Error',
          description: 'Failed to load profile. Please refresh the page.',
        });
      }
    } finally {
      isProcessingRef.current = false;
    }
  }, [gymData, toast]);

  // Simplified gym data fetching
  const fetchGymData = useCallback(async (gymId: string, signal?: AbortSignal) => {
    try {
      console.log('Fetching gym data for:', gymId);
      
      const { data: gymInfo, error } = await supabase
        .from('gyms')
        .select('id, name, code, parent_signup_code')
        .eq('id', gymId)
        .single();

      if (!error && gymInfo && !signal?.aborted) {
        console.log('Gym data fetched successfully:', gymInfo);
        setGymData(gymInfo);
      } else if (error && error.code !== 'PGRST116') {
        console.error('Failed to fetch gym data:', error);
        // Set fallback gym data
        if (!signal?.aborted) {
          setGymData({ id: gymId, name: 'Unknown Gym', code: 'N/A' });
        }
      }
    } catch (error) {
      console.error('Error fetching gym data:', error);
      if (!signal?.aborted) {
        setGymData({ id: gymId, name: 'Unknown Gym', code: 'N/A' });
      }
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!user) {
      console.log('Cannot refresh profile: No authenticated user');
      return;
    }
    
    // Cancel any ongoing profile fetch
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    
    abortControllerRef.current = new AbortController();
    await fetchUserProfile(user.id, abortControllerRef.current.signal);
  }, [user, fetchUserProfile]);

  const signIn = async (email: string, password: string) => {
    try {
      setLoading(true);
      
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;
      
      return { success: true };
    } catch (error: any) {
      console.error('Error signing in:', error.message);
      toast({
        variant: 'destructive',
        title: 'Sign In Failed',
        description: error.message || 'An error occurred during sign in. Please try again.',
      });
      setLoading(false);
      return { 
        success: false, 
        error: error.message 
      };
    }
  };

  const signUp = async (email: string, password: string, userData: { first_name: string; last_name: string; gymName?: string }) => {
    try {
      setIsSigningUp(true);
      setLoading(true);
      
      // Generate gym_id if gymName is provided
      let gymId = null;
      if (userData.gymName) {
        console.log('Creating gym with name:', userData.gymName);
        
        const { data: gymData, error: gymError } = await supabase
          .from('gyms')
          .insert({
            name: userData.gymName,
            signup_code: generateRandomCode(6),
            parent_signup_code: generateRandomCode(8),
          })
          .select()
          .single();
        
        if (gymError) {
          console.error('Error creating gym:', gymError);
          throw new Error('Failed to create gym');
        }
        
        gymId = gymData.id;
        console.log('Gym created successfully:', gymData);
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/`,
          data: {
            first_name: userData.first_name,
            last_name: userData.last_name,
            role: gymId ? 'admin' : 'parent',
            gym_id: gymId,
          },
        },
      });

      if (error) throw error;

      // If gym was created, insert user into users table
      if (gymId && data.user) {
        const { error: userError } = await supabase
          .from('users')
          .insert({
            id: data.user.id,
            email,
            first_name: userData.first_name,
            last_name: userData.last_name,
            role: 'admin',
            gym_id: gymId,
          });

        if (userError) {
          console.error('Error inserting user:', userError);
          // Continue anyway, as the trigger might handle this
        }
      }

      toast({
        title: 'Account Created',
        description: 'Please check your email to verify your account.',
      });

      return { success: true };
    } catch (error: any) {
      console.error('Error signing up:', error.message);
      toast({
        variant: 'destructive',
        title: 'Sign Up Failed',
        description: error.message || 'An error occurred during sign up. Please try again.',
      });
      return { 
        success: false, 
        error: error.message 
      };
    } finally {
      setIsSigningUp(false);
      setLoading(false);
    }
  };

  const signOut = async () => {
    try {
      // Cancel any ongoing operations
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      
      // Clear state before signing out
      setUser(null);
      setProfile(null);
      setSession(null);
      setGymData(null);
      setLoading(false);
      
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      
      // Navigate based on current path
      const currentPath = window.location.pathname;
      if (currentPath.startsWith('/staff')) {
        navigate('/staff/auth');
      } else if (currentPath.startsWith('/parent')) {
        navigate('/parent/auth');
      } else if (currentPath.startsWith('/admin') || currentPath === '/dashboard') {
        navigate('/admin/auth');
      } else {
        navigate('/');
      }
      
      toast({
        title: 'Signed Out',
        description: 'You have been successfully signed out.',
      });
    } catch (error: any) {
      console.error('Error signing out:', error.message);
      toast({
        variant: 'destructive',
        title: 'Sign Out Error',
        description: 'There was an issue signing out. Please try again.',
      });
    }
  };

  // Generate random code utility
  const generateRandomCode = (length: number): string => {
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += characters.charAt(Math.floor(Math.random() * characters.length));
    }
    return result;
  };

  // Auth state listener - simplified and coordinated
  useEffect(() => {
    if (initialized) return;

    console.log('Setting up auth state listener...');
    
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state changed:', event, session?.user?.id);
        
        // Cancel any ongoing operations
        if (abortControllerRef.current) {
          abortControllerRef.current.abort();
        }
        
        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
          if (session?.user && !isSigningUp) {
            setUser(session.user);
            setSession(session);
            
            // Create new abort controller for this operation
            abortControllerRef.current = new AbortController();
            await fetchUserProfile(session.user.id, abortControllerRef.current.signal);
          }
        } else if (event === 'SIGNED_OUT') {
          setUser(null);
          setProfile(null);
          setSession(null);
          setGymData(null);
          setLoading(false);
        }
      }
    );

    // Check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user && !isSigningUp) {
        console.log('Found existing session for user:', session.user.id);
        setUser(session.user);
        setSession(session);
        
        abortControllerRef.current = new AbortController();
        fetchUserProfile(session.user.id, abortControllerRef.current.signal);
      } else {
        setLoading(false);
      }
    });

    setInitialized(true);
    
    return () => {
      subscription.unsubscribe();
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [initialized, isSigningUp, fetchUserProfile]);

  const value = {
    user,
    profile,
    session,
    gymData,
    loading,
    showTutorial,
    setShowTutorial,
    signIn,
    signUp,
    signOut,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
