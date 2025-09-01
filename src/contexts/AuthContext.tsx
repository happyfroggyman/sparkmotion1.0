import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { getSupabase } from '@/lib/supabaseClient';
import { Session, User } from '@supabase/supabase-js';
import { useToast } from '@/hooks/use-toast';
import { UserRole } from '@/types/supabase';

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
  const [showTutorial, setShowTutorial] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  
  // Use refs to prevent duplicate profile fetches
  const isFetchingProfile = useRef(false);
  const lastUserId = useRef<string | null>(null);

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
      toast({
        variant: 'destructive',
        title: 'Sign In Failed',
        description: error.message || 'An error occurred during sign in. Please try again.',
      });
      return { 
        success: false, 
        error: error.message 
      };
    }
  };

  const signUp = async (email: string, password: string, userData: { first_name: string; last_name: string; gymName?: string }) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            ...userData,
            role: 'admin',
          },
          emailRedirectTo: `${window.location.origin}/`,
        },
      });

      if (error) throw error;
      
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
    }
  };

  const signOut = async () => {
    try {
      setUser(null);
      setProfile(null);
      setSession(null);
      setGymData(null);
      setLoading(false);
      isFetchingProfile.current = false;
      lastUserId.current = null;
      
      const { error } = await supabase.auth.signOut();
      
      if (error) {
        console.error('Error during signOut:', error);
        throw error;
      }
      
      navigate('/');
    } catch (error: any) {
      console.error('Error signing out:', error.message);
      toast({
        variant: 'destructive',
        title: 'Sign Out Error', 
        description: error.message || 'An error occurred during sign out.',
      });
    }
  };

  const refreshProfile = async () => {
    if (!user || isFetchingProfile.current) return;
    
    isFetchingProfile.current = true;
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();
        
      if (!error && data) {
        setProfile({
          ...data,
          gym_id: data.gym_id || user.user_metadata?.gym_id
        });
      }
    } catch (error) {
      console.error('Error refreshing profile:', error);
    } finally {
      isFetchingProfile.current = false;
    }
  };

  // Initialize auth state listener
  useEffect(() => {
    console.log('[AuthContext] Setting up auth state listener...');
    
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('[AuthContext] Auth state changed:', event, 'user_id:', session?.user?.id);
      
      setSession(session);
      
      if (event === 'SIGNED_IN' && session?.user) {
        const user = session.user;
        setUser(user);
        
        // Prevent duplicate profile fetches
        if (lastUserId.current === user.id) {
          console.log('[AuthContext] Profile already loaded for user:', user.id);
          setLoading(false);
          return;
        }
        
        lastUserId.current = user.id;
        
        // Check for gym_id in metadata first
        const gymId = user.user_metadata?.gym_id;
        console.log('[AuthContext] gym_id from metadata:', gymId);
        
        if (gymId) {
          // Create immediate profile from metadata to prevent "No gym ID" errors
          const metadataProfile: UserProfile = {
            id: user.id,
            first_name: user.user_metadata.first_name || '',
            last_name: user.user_metadata.last_name || '',
            role: (user.user_metadata.role as UserRole) || 'parent',
            avatar_url: null,
            gym_id: gymId,
            is_new_user: false
          };
          
          console.log('[AuthContext] Setting profile from metadata:', metadataProfile);
          setProfile(metadataProfile);
          setLoading(false);
          
          // Fetch gym data in background
          try {
            const { data: gymData, error } = await supabase
              .from('gyms')
              .select('id, name, code, parent_signup_code')
              .eq('id', gymId)
              .single();
              
            if (!error && gymData) {
              setGymData(gymData);
            } else {
              console.error('[AuthContext] Error fetching gym data:', error);
              setGymData({
                id: gymId,
                name: 'Unknown Gym',
                code: 'N/A'
              });
            }
          } catch (gymError) {
            console.error('[AuthContext] Error fetching gym data:', gymError);
          }
          
          // Try to enhance with database profile in background
          if (!isFetchingProfile.current) {
            isFetchingProfile.current = true;
            try {
              const { data: userData, error } = await supabase
                .from('users')
                .select('*')
                .eq('id', user.id)
                .maybeSingle();
                
              if (!error && userData) {
                setProfile({
                  ...userData,
                  gym_id: userData.gym_id || gymId // Fallback to metadata if db doesn't have it
                });
              }
            } catch (profileError) {
              console.error('[AuthContext] Error fetching enhanced profile:', profileError);
            } finally {
              isFetchingProfile.current = false;
            }
          }
        } else {
          // No gym_id in metadata - try to get from database
          console.warn('[AuthContext] No gym_id in metadata, checking database...');
          
          if (!isFetchingProfile.current) {
            isFetchingProfile.current = true;
            try {
              const { data: userData, error } = await supabase
                .from('users')
                .select('*')
                .eq('id', user.id)
                .maybeSingle();
                
              if (!error && userData) {
                setProfile(userData);
                if (userData.gym_id) {
                  // Update metadata with gym_id
                  await supabase.auth.updateUser({
                    data: { gym_id: userData.gym_id }
                  });
                }
              } else {
                console.error('[AuthContext] No profile found in database');
                toast({
                  variant: 'destructive',
                  title: 'Profile Error',
                  description: 'No gym ID found. Please contact support.',
                });
              }
            } catch (profileError) {
              console.error('[AuthContext] Error fetching profile from database:', profileError);
            } finally {
              isFetchingProfile.current = false;
            }
          }
          
          setLoading(false);
        }
      } else if (event === 'SIGNED_OUT') {
        console.log('[AuthContext] User signed out');
        setUser(null);
        setProfile(null);
        setGymData(null);
        setLoading(false);
        isFetchingProfile.current = false;
        lastUserId.current = null;
      } else if (event === 'TOKEN_REFRESHED' && session?.user) {
        console.log('[AuthContext] Token refreshed');
        setUser(session.user);
      } else {
        setLoading(false);
      }
    });

    // Check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        console.log('[AuthContext] Found existing session');
        // The auth state change listener will handle this
      } else {
        setLoading(false);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [toast, navigate]);

  return (
    <AuthContext.Provider
      value={{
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
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;