
import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Session, User } from '@supabase/supabase-js';
import { useToast } from '@/hooks/use-toast';
import { User as AppUser, Gym, UserRole } from '@/types/supabase';

interface UserProfile {
  id: string;
  first_name: string | null;
  last_name: string | null;
  role: UserRole | null;
  avatar_url: string | null;
}

interface GymData {
  id: string;
  name: string;
  code?: string;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  session: Session | null;
  gymData: GymData | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (email: string, password: string, userData: { first_name: string; last_name: string }) => Promise<{ success: boolean; error?: string }>;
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
  const navigate = useNavigate();
  const { toast } = useToast();
  
  // Use refs to track the last fetched user ID and whether a fetch is in progress
  const lastFetchedUserIdRef = useRef<string | null>(null);
  const isFetchingRef = useRef(false);

  useEffect(() => {
    console.log('AuthProvider mounted, loading state:', loading);

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state changed:', event, session?.user?.id || 'No session');
        if (session?.user?.user_metadata) {
          console.log('User metadata in auth state change:', JSON.stringify(session.user.user_metadata));
        }
        
        setSession(session);
        setUser(session?.user ?? null);

        if (session?.user) {
          // Check if we've already fetched the profile for this user or if a fetch is in progress
          if (lastFetchedUserIdRef.current === session.user.id || isFetchingRef.current) {
            console.log(`Profile already fetched or fetch in progress for user ${session.user.id}, skipping fetch.`);
            return;
          }

          // Mark that a fetch is in progress
          isFetchingRef.current = true;

          try {
            // Use setTimeout to avoid potential deadlocks
            await new Promise(resolve => setTimeout(resolve, 0));
            await fetchUserProfile(session.user);
            lastFetchedUserIdRef.current = session.user.id;
          } finally {
            isFetchingRef.current = false;
          }
        } else {
          setProfile(null);
          setGymData(null);
          lastFetchedUserIdRef.current = null;
          isFetchingRef.current = false;
        }
      }
    );

    const initializeAuth = async () => {
      try {
        if (initialized) return;
        
        const { data: { session } } = await supabase.auth.getSession();
        console.log('Initial session check:', session?.user?.id || 'No session');
        if (session?.user?.user_metadata) {
          console.log('User metadata in initial session:', JSON.stringify(session.user.user_metadata));
        }
        
        setSession(session);
        setUser(session?.user ?? null);
        
        if (session?.user && lastFetchedUserIdRef.current !== session.user.id && !isFetchingRef.current) {
          isFetchingRef.current = true;
          try {
            await fetchUserProfile(session.user);
            lastFetchedUserIdRef.current = session.user.id;
          } finally {
            isFetchingRef.current = false;
          }
        }
      } catch (error) {
        console.error('Error initializing auth:', error);
      } finally {
        setLoading(false);
        setInitialized(true);
      }
    };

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

  const fetchUserProfile = async (user: User, retries = 3, delay = 1000) => {
    try {
      console.log('Adding initial delay before fetching user profile...');
      await new Promise(resolve => setTimeout(resolve, 1000)); // Reduced initial delay to 1 second

      // First, try to get gym data directly from user metadata if available
      if (!user.user_metadata) {
        console.error('No user metadata available for user:', user.id);
      } else if (!user.user_metadata.gym_id) {
        console.error('No gym_id found in user metadata for user:', user.id);
        console.log('Available user metadata:', JSON.stringify(user.user_metadata));
      } else {
        const gymId = user.user_metadata.gym_id;
        console.log(`Trying to fetch gym data directly using metadata gym_id: ${gymId}`);
        
        try {
          // Add timeout to prevent hanging
          const fetchPromise = supabase
            .from('gyms')
            .select('id, name, code')
            .eq('id', gymId)
            .single();
            
          const timeoutPromise = new Promise<never>((_, reject) => 
            setTimeout(() => reject(new Error('Fetch gym data from metadata timed out after 20 seconds')), 20000)
          );
          
          const { data: gymData, error: gymError } = await Promise.race([fetchPromise, timeoutPromise]);

          if (gymError) {
            console.error('Could not fetch gym data from metadata directly:', gymError);
            console.error('Error details:', {
              code: gymError.code,
              message: gymError.message,
              details: gymError.details
            });
            
            // Check for no rows returned error
            if (gymError.code === 'PGRST116') {
              console.error(`Gym record with id ${gymId} not found in gyms table`);
              // Set a fallback value for the gym name
              setGymData({
                id: gymId,
                name: 'Unknown Gym',
                code: 'N/A'
              });
              console.log('Set fallback gym data:', { id: gymId, name: 'Unknown Gym', code: 'N/A' });
            }
          } else if (gymData) {
            console.log('Gym data fetched successfully from metadata:', gymData);
            setGymData(gymData);
          } else {
            console.log('No gym data returned from metadata fetch, but no error either');
          }
        } catch (err) {
          console.error('Error fetching gym data from metadata:', err);
        }
      }

      // Continue with user profile fetch regardless of whether gym data fetch succeeded
      for (let attempt = 1; attempt <= retries; attempt++) {
        try {
          console.log(`Fetching user profile, attempt ${attempt} of ${retries} for user ID: ${user.id}`);
          
          const fetchPromise = supabase
            .from('users')
            .select('*')
            .eq('id', user.id)
            .single();

          const { data: userData, error: userError } = await Promise.race([
            fetchPromise,
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error('Fetch user profile timed out after 20 seconds')), 20000)
            ),
          ]);

          if (userError) {
            console.log(`User fetch error on attempt ${attempt}:`, userError);
            console.error('Error details:', {
              code: userError.code,
              message: userError.message,
              details: userError.details
            });
            
            if (userError.code === 'PGRST116' && attempt < retries) {
              console.log(`User profile not found on attempt ${attempt}, retrying in ${delay}ms...`);
              await new Promise(resolve => setTimeout(resolve, delay));
              continue;
            }
           
            throw userError;
          }

          console.log('User profile fetched successfully:', userData);
          setProfile({
            id: userData.id,
            first_name: userData.first_name,
            last_name: userData.last_name,
            role: userData.role,
            avatar_url: null // This field isn't in your schema but kept for compatibility
          });
          console.log('Profile state updated:', {
            id: userData.id,
            first_name: userData.first_name,
            last_name: userData.last_name,
            role: userData.role,
            avatar_url: null
          });

          // Only try to fetch gym data if we don't already have it from the metadata fetch
          if (userData.gym_id && !gymData) {
            console.log(`Fetching gym data for gym_id: ${userData.gym_id}`);
            const gymFetchPromise = supabase
              .from('gyms')
              .select('id, name, code')  // Include the code field
              .eq('id', userData.gym_id)
              .single();

            const { data: gymData, error: gymError } = await Promise.race([
              gymFetchPromise,
              new Promise<never>((_, reject) =>
                setTimeout(() => reject(new Error('Fetch gym data timed out after 20 seconds')), 20000)
              ),
            ]);

            if (gymError) {
              console.error('Error fetching gym data:', gymError);
              console.error('Error details:', {
                code: gymError.code,
                message: gymError.message,
                details: gymError.details
              });
              
              // Check for no rows returned error
              if (gymError.code === 'PGRST116') {
                console.error(`Gym record with id ${userData.gym_id} not found in gyms table`);
                // Set a fallback value for the gym name
                setGymData({
                  id: userData.gym_id,
                  name: 'Unknown Gym',
                  code: 'N/A'
                });
                console.log('Set fallback gym data:', { id: userData.gym_id, name: 'Unknown Gym', code: 'N/A' });
              }
              throw gymError;
            }
           
            console.log('Gym data fetched successfully:', gymData);
            setGymData({
              id: gymData.id,
              name: gymData.name,
              code: gymData.code  // Include the code in the state
            });
            console.log('Gym data state updated:', { 
              id: gymData.id, 
              name: gymData.name,
              code: gymData.code
            });
          } else if (!gymData) {
            console.log('No gym_id associated with user, checking user metadata...');
            // Fallback to user metadata if no gym_id in profile
            if (user.user_metadata?.gym_id) {
              const gymId = user.user_metadata.gym_id;
              console.log(`Falling back to user metadata gym_id: ${gymId}`);
              
              try {
                const timeoutPromise = new Promise<never>((_, reject) => 
                  setTimeout(() => reject(new Error('Fallback gym fetch timed out after 20 seconds')), 20000)
                );
                
                const fetchPromise = supabase
                  .from('gyms')
                  .select('id, name, code')
                  .eq('id', gymId)
                  .single();
                  
                const { data: gymData, error: gymError } = await Promise.race([fetchPromise, timeoutPromise]);
                  
                if (gymError) {
                  console.error('Error fetching gym data from metadata:', gymError);
                  console.error('Error details:', {
                    code: gymError.code,
                    message: gymError.message,
                    details: gymError.details
                  });
                  
                  // Check for no rows returned error
                  if (gymError.code === 'PGRST116') {
                    console.error(`Gym record with id ${gymId} not found in gyms table`);
                    // Set a fallback value for the gym name
                    setGymData({
                      id: gymId,
                      name: 'Unknown Gym',
                      code: 'N/A'
                    });
                    console.log('Set fallback gym data:', { id: gymId, name: 'Unknown Gym', code: 'N/A' });
                  }
                } else if (gymData) {
                  console.log('Gym data fetched successfully from metadata:', gymData);
                  setGymData({
                    id: gymData.id,
                    name: gymData.name,
                    code: gymData.code
                  });
                }
              } catch (err) {
                console.error('Error in fallback gym data fetch:', err);
              }
            } else {
              console.error('No gym_id found in either user profile or user metadata');
            }
          }
         
          return;
        } catch (error) {
          console.error(`Error fetching user profile on attempt ${attempt}:`, error);
          if (attempt === retries) {
            console.error('All retries exhausted, falling back to metadata...');
            
            // Fallback to user metadata if all retries are exhausted and we still don't have gym data
            if (user.user_metadata?.gym_id && !gymData) {
              const gymId = user.user_metadata.gym_id;
              console.log(`Final fallback to user metadata gym_id: ${gymId}`);
              
              try {
                const timeoutPromise = new Promise<never>((_, reject) => 
                  setTimeout(() => reject(new Error('Final fallback gym fetch timed out after 20 seconds')), 20000)
                );
                
                const fetchPromise = supabase
                  .from('gyms')
                  .select('id, name, code')
                  .eq('id', gymId)
                  .single();
                  
                const { data: gymData, error: gymError } = await Promise.race([fetchPromise, timeoutPromise]);
                  
                if (gymError) {
                  console.error('Error fetching gym data from metadata fallback:', gymError);
                  console.error('Error details:', {
                    code: gymError.code,
                    message: gymError.message,
                    details: gymError.details
                  });
                  
                  // Check for no rows returned error
                  if (gymError.code === 'PGRST116') {
                    console.error(`Gym record with id ${gymId} not found in gyms table`);
                    // Set a fallback value for the gym name
                    setGymData({
                      id: gymId,
                      name: 'Unknown Gym',
                      code: 'N/A'
                    });
                    console.log('Set fallback gym data:', { id: gymId, name: 'Unknown Gym', code: 'N/A' });
                  }
                } else if (gymData) {
                  console.log('Gym data fetched successfully from metadata fallback:', gymData);
                  setGymData({
                    id: gymData.id,
                    name: gymData.name,
                    code: gymData.code
                  });
                }
              } catch (err) {
                console.error('Final error fetching gym data:', err);
              }
            }
          } else {
            console.log(`Retrying after ${delay * attempt}ms...`);
            await new Promise(resolve => setTimeout(resolve, delay * attempt));
          }
        }
      }
    } catch (error) {
      console.error('Error fetching user profile after all retries:', error);
    } finally {
      setLoading(false);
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
      setUser(null);
      setProfile(null);
      setGymData(null);
      setSession(null);
      
      const signOutPromise = supabase.auth.signOut();
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Sign out request timed out')), 5000);
      });
      
      try {
        await Promise.race([signOutPromise, timeoutPromise]);
        console.log('User signed out successfully from Supabase');
      } catch (timeoutError) {
        console.warn('Supabase signOut timed out, but local state was cleared:', timeoutError);
      }
      
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        console.warn('Session still exists after signOut!', data.session);
        
        try {
          localStorage.removeItem('supabase.auth.token');
          console.log('Forcefully removed auth token from localStorage');
        } catch (e) {
          console.error('Failed to remove auth token from localStorage:', e);
        }
      } else {
        console.log('Session successfully cleared confirmed');
      }
      
      return;
    } catch (error) {
      console.error('Error in signOut function:', error);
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
        refreshProfile: () => user && fetchUserProfile(user),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
