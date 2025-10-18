import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabaseClient';
import { Session, User } from '@supabase/supabase-js';
import { useToast } from '@/hooks/use-toast';
import { User as AppUser, Gym, UserRole } from '@/types/supabase';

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
  userCreationInProgress: boolean;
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
  const [isSigningUp, setIsSigningUp] = useState(false);
  const [userCreationInProgress, setUserCreationInProgress] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const abortControllerRef = useRef<AbortController | null>(null);
  const lastFetchedUserIdRef = useRef<string | null>(null);
  const mountedRef = useRef(true);
  const userRef = useRef<User | null>(null);
  const restoreTimerRef = useRef<number | null>(null);

  const generateRandomCode = (length: number): string => {
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += characters.charAt(Math.floor(Math.random() * characters.length));
    }
    return result;
  };

  const fetchGymData = async (gymId: string, signal?: AbortSignal): Promise<GymData | null> => {
    try {
      console.log(`Fetching gym data for gym_id: ${gymId}`);
      
      const { data: gymData, error: gymError } = await supabase
        .from('gyms')
        .select('id, name, code, parent_signup_code')
        .eq('id', gymId)
        .maybeSingle();

      if (signal?.aborted) return null;

      if (gymError) {
        console.error('Error fetching gym data:', gymError);
        return { id: gymId, name: 'Unknown Gym', code: 'N/A' };
      }

      if (!gymData) {
        console.warn(`No gym found with id ${gymId}`);
        return { id: gymId, name: 'Unknown Gym', code: 'N/A' };
      }

      console.log('Gym data fetched successfully:', gymData);
      return gymData;
    } catch (error) {
      if (signal?.aborted) return null;
      console.error('Error fetching gym data:', error);
      return { id: gymId, name: 'Unknown Gym', code: 'N/A' };
    }
  };

  const fetchUserProfile = async (currentUser: User, signal?: AbortSignal) => {
    try {
      if (lastFetchedUserIdRef.current === currentUser.id && profile) {
        console.log('Profile already fetched for this user, skipping');
        return;
      }

      console.log('Fetching user profile for user:', currentUser.id);
      
      // First, set profile from metadata immediately to prevent loading delays
      const gymId = currentUser.user_metadata?.gym_id;
      console.log('Initial gym_id from metadata:', gymId);

      if (currentUser.user_metadata) {
        const metadataProfile = {
          id: currentUser.id,
          first_name: currentUser.user_metadata.first_name || '',
          last_name: currentUser.user_metadata.last_name || '',
          role: currentUser.user_metadata.role || 'parent',
          avatar_url: null,
          gym_id: gymId,
          is_new_user: false
        };
        
        if (!signal?.aborted && mountedRef.current) {
          console.log('Setting initial profile from metadata:', metadataProfile);
          setProfile(metadataProfile);
          setLoading(false);
        }

        // Fetch gym data in parallel if we have gym_id
        if (gymId && !signal?.aborted) {
          fetchGymData(gymId, signal).then(fetchedGymData => {
            if (fetchedGymData && !signal?.aborted && mountedRef.current) {
              console.log('Setting gym data:', fetchedGymData);
              setGymData(fetchedGymData);
            }
          });
        }
      }

      // Try to enhance profile with database data
      try {
        console.log('Fetching enhanced profile from database...');
        
        const { data: userData, error: userError } = await supabase
          .from('users')
          .select('*, is_new_user')
          .eq('id', currentUser.id)
          .maybeSingle();

        if (signal?.aborted) return;

        if (userError) {
          console.log('Database profile fetch error:', userError);
          // Keep the metadata-based profile; we'll finalize loading below
        }

        if (userData) {
          const finalGymId = userData.gym_id || gymId;
          
          const enhancedProfile = {
            id: userData.id,
            first_name: userData.first_name,
            last_name: userData.last_name,
            role: userData.role,
            avatar_url: userData.avatar_url,
            gym_id: finalGymId,
            is_new_user: userData.is_new_user
          };
          
          if (!signal?.aborted && mountedRef.current) {
            console.log('Updating profile with database data:', enhancedProfile);
            setProfile(enhancedProfile);

            // Update gym data if we have a new gym_id
            if (finalGymId && (!gymData || gymData.id !== finalGymId)) {
              fetchGymData(finalGymId, signal).then(fetchedGymData => {
                if (fetchedGymData && !signal?.aborted && mountedRef.current) {
                  setGymData(fetchedGymData);
                }
              });
            }
          }
        }
        
        lastFetchedUserIdRef.current = currentUser.id;
        if (!signal?.aborted && mountedRef.current) {
          console.log('fetchUserProfile complete; marking loading=false');
          setLoading(false);
        }
      } catch (error) {
        if (signal?.aborted) return;
        console.error('Error enhancing profile from database:', error);
        // Keep the metadata-based profile; finalize loading
        if (mountedRef.current) {
          setLoading(false);
        }
      }
    } catch (error) {
      if (signal?.aborted) return;
      console.error('Error in fetchUserProfile:', error);
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  };

  const refreshProfile = useCallback(async () => {
    console.log('Manually refreshing profile data');
    if (!user) {
      console.log('Cannot refresh profile: No authenticated user');
      return;
    }
    
    // Cancel any existing fetch
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    
    const abortController = new AbortController();
    abortControllerRef.current = abortController;
    
    try {
      await fetchUserProfile(user, abortController.signal);
      console.log('Profile data refreshed');
    } catch (error) {
      if (abortController.signal.aborted) return;
      console.error('Error refreshing profile:', error);
    }
  }, [user]);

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
      setIsSigningUp(true);
      setUserCreationInProgress(true);
      console.log('Starting signup process');
      
      // Generate gym_id if gymName is provided
      let gymId = null;
      if (userData.gymName) {
        console.log('Creating gym with name:', userData.gymName);
        try {
          const { data: gymData, error: gymError } = await supabase
            .from('gyms')
            .insert({
              name: userData.gymName,
              slug: userData.gymName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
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
        } catch (gymError) {
          console.error('Failed to create gym:', gymError);
          toast({
            variant: 'destructive',
            title: 'Gym Creation Failed',
            description: 'Failed to create gym. Please try again.',
          });
          return { success: false, error: 'Failed to create gym' };
        }
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            first_name: userData.first_name,
            last_name: userData.last_name,
            role: 'admin',
            gym_id: gymId,
          },
          emailRedirectTo: `${window.location.origin}/`
        }
      });

      if (error) throw error;

      // Ensure user record is created in public.users table
      if (data.user && data.user.id) {
        console.log('Creating user record in public.users table...');
        try {
          const { error: userInsertError } = await supabase
            .from('users')
            .insert({
              id: data.user.id,
              email: email,
              first_name: userData.first_name,
              last_name: userData.last_name,
              role: 'admin',
              gym_id: gymId,
            });
          
          if (userInsertError) {
            console.error('Error creating user record:', userInsertError);
            // Don't throw error here as auth user was created successfully
          } else {
            console.log('User record created successfully in public.users');
          }
        } catch (userError) {
          console.error('Failed to create user record:', userError);
        }
      }

      if (error) throw error;

      toast({
        title: 'Account created successfully',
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
      // Keep userCreationInProgress true for a bit longer to prevent MessageContext errors
      setTimeout(() => {
        setUserCreationInProgress(false);
      }, 5000);
    }
  };

  const signOut = async () => {
    try {
      // Cancel any pending operations
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      
      await supabase.auth.signOut();
      
      // Clear state
      setUser(null);
      setProfile(null);
      setSession(null);
      setGymData(null);
      setLoading(false);
      lastFetchedUserIdRef.current = null;
      
      // Redirect appropriately depending on domain
      const isPortalSubdomain = typeof window !== 'undefined' && window.location.hostname.startsWith('portal.');
      if (isPortalSubdomain) {
        const parts = window.location.pathname.split('/').filter(Boolean);
        const slug = parts[0];
        navigate(slug ? `/${slug}` : '/');
      } else {
        navigate('/');
      }
    } catch (error: any) {
      console.error('Error signing out:', error.message);
    }
  };

  // Keep a ref of the latest user to avoid stale closures
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  // Initialize auth state and set up listener
  useEffect(() => {
    console.log('AuthProvider mounted');
    mountedRef.current = true;

    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, currentSession) => {
      console.log('Auth state changed:', event, currentSession?.user?.id);
      
      if (!mountedRef.current) return;

      setSession(currentSession);

      const clearRestoreTimer = () => {
        if (restoreTimerRef.current) {
          clearTimeout(restoreTimerRef.current);
          restoreTimerRef.current = null;
        }
      };
      
      if (event === 'INITIAL_SESSION') {
        if (currentSession?.user) {
          setUser(currentSession.user);

          if (abortControllerRef.current) abortControllerRef.current.abort();
          const abortController = new AbortController();
          abortControllerRef.current = abortController;

          // Defer Supabase calls to avoid potential deadlocks
          setTimeout(() => {
            console.log('Ensuring user profile exists in database (INITIAL_SESSION)...');
            supabase.functions
              .invoke('ensure-user-profile', {
                headers: { Authorization: `Bearer ${currentSession.access_token}` },
              })
              .then(({ data, error }) => {
                if (error) {
                  console.error('Error ensuring user profile (INITIAL_SESSION):', error);
                } else {
                  console.log('User profile ensured (INITIAL_SESSION):', data);
                }
              })
              .finally(() => {
                fetchUserProfile(currentSession.user!, abortController.signal);
              });
          }, 0);
          clearRestoreTimer();
        } else {
          // Allow a short grace period for session restoration before declaring unauthenticated
          restoreTimerRef.current = window.setTimeout(() => {
            if (!userRef.current && mountedRef.current) {
              console.log('INITIAL_SESSION with no user after grace period; marking loading=false');
              setLoading(false);
            }
          }, 800);
        }
      } else if (event === 'SIGNED_IN' && currentSession?.user) {
        setUser(currentSession.user);
        clearRestoreTimer();

        if (abortControllerRef.current) abortControllerRef.current.abort();
        const abortController = new AbortController();
        abortControllerRef.current = abortController;

        // Defer Supabase calls to avoid potential deadlocks
        setTimeout(() => {
          console.log('Ensuring user profile exists in database...');
          supabase.functions
            .invoke('ensure-user-profile', {
              headers: { Authorization: `Bearer ${currentSession.access_token}` },
            })
            .then(({ data, error }) => {
              if (error) {
                console.error('Error ensuring user profile:', error);
              } else {
                console.log('User profile ensured successfully:', data);
              }
            })
            .finally(() => {
              fetchUserProfile(currentSession.user!, abortController.signal);
            });
        }, 0);
      } else if (event === 'SIGNED_OUT') {
        clearRestoreTimer();
        setUser(null);
        setProfile(null);
        setGymData(null);
        setSession(null);
        setLoading(false);
        lastFetchedUserIdRef.current = null;
      } else if (event === 'USER_UPDATED' && currentSession?.user) {
        setUser(currentSession.user);
      }
    });

    // Check for existing session
    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      if (!mountedRef.current) return;
      
      console.log('Initial session check:', currentSession?.user?.id);
      setSession(currentSession);
      
      if (currentSession?.user) {
        setUser(currentSession.user);
        
        const abortController = new AbortController();
        abortControllerRef.current = abortController;
        
        // Defer Supabase calls to avoid potential deadlocks
        setTimeout(() => {
          try {
            console.log('Ensuring user profile exists in database (initial session)...');
            supabase.functions.invoke('ensure-user-profile', {
              headers: { Authorization: `Bearer ${currentSession.access_token}` },
            }).then(({ data, error }) => {
              if (error) {
                console.error('Error ensuring user profile (initial):', error);
              } else {
                console.log('User profile ensured (initial):', data);
              }
            }).finally(() => {
              fetchUserProfile(currentSession.user!, abortController.signal);
            });
          } catch (error) {
            console.error('Error calling ensure-user-profile (initial):', error);
            fetchUserProfile(currentSession.user!, abortController.signal);
          }
        }, 0);
      } else {
        // Do not immediately mark loading=false; wait for onAuthStateChange grace period
        console.log('Initial session is null; waiting for onAuthStateChange to resolve');
      }
    });

    return () => {
      console.log('AuthProvider unmounting');
      mountedRef.current = false;
      
      // Cancel any pending operations
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      
      subscription.unsubscribe();
    };
  }, []);

  const contextValue: AuthContextType = {
    user,
    profile,
    session,
    gymData,
    loading,
    showTutorial,
    userCreationInProgress,
    setShowTutorial,
    signIn,
    signUp,
    signOut,
    refreshProfile,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};
