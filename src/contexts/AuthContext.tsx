
import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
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
  gym_id?: string;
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
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (email: string, password: string, userData: { first_name: string; last_name: string; gymName?: string }) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Add a global variable to track if an AuthProvider instance is already mounted
let isAuthProviderMounted = false;

// Add a global variable to track authenticated state to prevent overwriting with null
let hasAuthenticatedSession = false;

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
  const [isSigningUp, setIsSigningUp] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const lastFetchedUserIdRef = useRef<string | null>(null);
  const isFetchingRef = useRef(false);
  const hasSignedInRef = useRef(false);

  // Log instance mounting to detect multiple instances
  useEffect(() => {
    console.log('AuthProvider mounted, loading state:', loading);
    
    if (isAuthProviderMounted) {
      console.error('WARNING: Multiple AuthProvider instances detected!');
    } else {
      isAuthProviderMounted = true;
    }
    
    return () => {
      console.log('AuthProvider unmounted');
      isAuthProviderMounted = false;
    };
  }, [loading]);

  const generateRandomCode = (length: number): string => {
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += characters.charAt(Math.floor(Math.random() * characters.length));
    }
    return result;
  };

  const fetchGymDataWithRetry = async (gymId: string, retries = 3, delay = 5000) => {
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        console.log(`Fetching gym data for gym_id: ${gymId}, attempt ${attempt} of ${retries}`);
        const fetchPromise = supabase
          .from('gyms')
          .select('id, name, code, parent_signup_code')
          .eq('id', gymId)
          .single();

        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error(`Fetch gym data timed out after 60 seconds (attempt ${attempt})`)), 60000)
        );

        const { data: gymData, error: gymError } = await Promise.race([fetchPromise, timeoutPromise]);

        if (gymError) {
          console.error(`Error fetching gym data (attempt ${attempt}):`, {
            code: gymError.code,
            message: gymError.message,
            details: gymError.details,
          });
          if (gymError.code === 'PGRST116') {
            console.error(`Gym record with id ${gymId} not found in gyms table`);
            return { data: { id: gymId, name: 'Unknown Gym', code: 'N/A' }, error: null };
          }
          throw gymError;
        }

        console.log(`Gym data fetched successfully (attempt ${attempt}):`, gymData);
        return { data: gymData, error: null };
      } catch (err: any) {
        console.error(`Error fetching gym data (attempt ${attempt}):`, err);
        if (err.message.includes('timed out')) {
          console.error(`Gym data fetch timed out after 60 seconds (attempt ${attempt})`);
        } else if (err.message.includes('NetworkError') || err.message.includes('Failed to fetch')) {
          console.error(`Network error detected during gym data fetch (attempt ${attempt}):`, err.message);
        } else {
          console.error(`Unexpected error during gym data fetch (attempt ${attempt}):`, err.message);
        }
        
        if (attempt === retries) {
          console.error('All retries exhausted for gym data fetch');
          return { data: { id: gymId, name: 'Unknown Gym', code: 'N/A' }, error: err };
        }
        console.log(`Retrying gym data fetch after ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
    return { data: { id: gymId, name: 'Unknown Gym', code: 'N/A' }, error: new Error('Failed to fetch gym data after all retries') };
  };

  const fetchUserProfile = async (user: User, retries = 3, delay = 5000) => {
    try {
      if (isFetchingRef.current) {
        console.log(`Profile fetch already in progress for user ${user.id}, waiting for it to complete.`);
        return;
      }

      isFetchingRef.current = true;
      console.log('Adding initial delay before fetching user profile...');
      await new Promise(resolve => setTimeout(resolve, 250));

      if (!user.user_metadata) {
        console.error('No user metadata available for user:', user.id);
        toast({
          variant: 'destructive',
          title: 'Profile Error',
          description: 'No user metadata found. Please contact support.',
        });
      } else if (!user.user_metadata.gym_id) {
        console.error('No gym_id found in user metadata for user:', user.id);
        console.log('Available user metadata:', JSON.stringify(user.user_metadata));
        
        // Try to fix missing gym_id in metadata by fetching from users table
        console.log('Attempting to fix user metadata with missing gym_id...');
        try {
          const { data: fixResult, error: fixError } = await supabase.functions.invoke('fix-user-metadata');
          if (fixError) {
            console.error('Error fixing user metadata:', fixError);
            toast({
              variant: 'destructive',
              title: 'Profile Error', 
              description: 'Failed to fix user metadata. Please try refreshing the page.',
            });
          } else if (fixResult?.success) {
            console.log('Successfully fixed user metadata:', fixResult);
            // Refresh the session to get updated metadata
            const { data: refreshedSession } = await supabase.auth.refreshSession();
            if (refreshedSession.user?.user_metadata?.gym_id) {
              console.log('Updated metadata now includes gym_id:', refreshedSession.user.user_metadata.gym_id);
              const gymId = refreshedSession.user.user_metadata.gym_id;
              const { data: gymData, error: gymError } = await fetchGymDataWithRetry(gymId);
              if (gymError) {
                console.error('Failed to fetch gym data after metadata fix:', gymError);
                setGymData({ id: gymId, name: 'Unknown Gym', code: 'N/A' });
                toast({
                  variant: 'destructive',
                  title: 'Gym Data Error',
                  description: 'Failed to fetch gym information.',
                });
              } else if (gymData) {
                console.log('Gym data fetched successfully after metadata fix:', gymData);
                setGymData(gymData);
                toast({
                  title: 'Profile Updated',
                  description: 'Successfully loaded gym information.',
                });
              }
            }
          }
        } catch (fixError) {
          console.error('Failed to fix user metadata:', fixError);
          toast({
            variant: 'destructive',
            title: 'Error',
            description: 'Failed to update user profile. Please try again.',
          });
        }
      } else {
        const gymId = user.user_metadata.gym_id;
        console.log(`Trying to fetch gym data directly using metadata gym_id: ${gymId}`);
        
        const { data: gymData, error: gymError } = await fetchGymDataWithRetry(gymId);
        if (gymError) {
          console.error('Failed to fetch gym data from metadata after all retries:', gymError);
          setGymData({ id: gymId, name: 'Unknown Gym', code: 'N/A' });
          console.log('Set fallback gym data:', { id: gymId, name: 'Unknown Gym', code: 'N/A' });
          toast({
            variant: 'destructive',
            title: 'Gym Data Error', 
            description: 'Failed to fetch gym data after all retries.',
          });
        } else if (gymData) {
          console.log('Gym data fetched successfully from metadata:', gymData);
          setGymData(gymData);
          console.log('Gym data state updated:', gymData);
        }
      }

      console.log('Adding delay before fetching user profile to avoid rate limiting...');
      await new Promise(resolve => setTimeout(resolve, 250));

      for (let attempt = 1; attempt <= retries; attempt++) {
        try {
          console.log(`Fetching user profile, attempt ${attempt} of ${retries} for user ID: ${user.id}`);
          
          const fetchPromise = supabase
            .from('users')
            .select('*')
            .eq('id', user.id)
            .maybeSingle();

          const { data: userData, error: userError } = await Promise.race([
            fetchPromise,
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error('Fetch user profile timed out after 60 seconds')), 60000)
            ),
          ]);

          if (userError) {
            console.log(`User fetch error on attempt ${attempt}:`, {
              code: userError.code,
              message: userError.message,
              details: userError.details
            });
            
            // Handle infinite recursion error by using JWT metadata as fallback
            if (userError.code === '42P17') {
              console.warn('Infinite recursion detected in RLS policy, using JWT metadata as fallback');
              const jwtMetadata = user.user_metadata;
              const newProfile = {
                id: user.id,
                first_name: jwtMetadata?.first_name || '',
                last_name: jwtMetadata?.last_name || '',
                role: jwtMetadata?.role || 'parent',
                avatar_url: null,
                gym_id: jwtMetadata?.gym_id || null
              };
              
              console.log('Using JWT metadata for profile:', newProfile);
              setProfile(newProfile);
              
              toast({
                title: 'Profile Loaded',
                description: 'Profile loaded using cached data. Please refresh if you experience issues.',
              });
              
              return; // Exit function successfully with JWT fallback
            }
            
            if (userError.code === 'PGRST116' && attempt < retries) {
              console.log(`User profile not found on attempt ${attempt}, retrying in ${delay}ms...`);
              await new Promise(resolve => setTimeout(resolve, delay));
              continue;
            }
           
            throw userError;
          }

          if (userData.gym_id === null && attempt < retries && isSigningUp) {
            console.log(`User profile found but gym_id is null on attempt ${attempt}, retrying in ${delay}ms...`);
            await new Promise(resolve => setTimeout(resolve, delay));
            continue;
          }

          console.log('User profile fetched successfully:', userData);
          console.log('userData.gym_id type:', typeof userData.gym_id, 'value:', userData.gym_id);
          
          const newProfile = {
            id: userData.id,
            first_name: userData.first_name,
            last_name: userData.last_name,
            role: userData.role,
            avatar_url: null,
            gym_id: userData.gym_id
          };
          
          console.log('DEBUG: About to set profile with gym_id:', userData.gym_id, 'type:', typeof userData.gym_id);
          console.log('DEBUG: Full newProfile object:', JSON.stringify(newProfile, null, 2));
          
          setProfile(newProfile);
          console.log('Profile state updated:', newProfile);
          
          // Additional debug log after setting profile
          setTimeout(() => {
            console.log('DEBUG: Profile state after setState (async check):', JSON.stringify(newProfile, null, 2));
          }, 100);

          if (userData.gym_id && !gymData) {
            console.log(`Fetching gym data for gym_id: ${userData.gym_id}`);
            const { data: gymData, error: gymError } = await fetchGymDataWithRetry(userData.gym_id);
            if (gymError) {
              console.error('Failed to fetch gym data after all retries:', gymError);
              setGymData({ id: userData.gym_id, name: 'Unknown Gym', code: 'N/A' });
              console.log('Set fallback gym data:', { id: userData.gym_id, name: 'Unknown Gym', code: 'N/A' });
            } else if (gymData) {
              console.log('Gym data fetched successfully:', gymData);
              setGymData(gymData);
              console.log('Gym data state updated:', gymData);
            }
          } else if (!gymData) {
            console.log('No gym_id associated with user, checking user metadata...');
            if (user.user_metadata?.gym_id) {
              const gymId = user.user_metadata.gym_id;
              console.log(`Falling back to user metadata gym_id: ${gymId}`);
              
              const { data: gymData, error: gymError } = await fetchGymDataWithRetry(gymId);
              if (gymError) {
                console.error('Failed to fetch gym data from metadata after all retries:', gymError);
                setGymData({ id: gymId, name: 'Unknown Gym', code: 'N/A' });
                console.log('Set fallback gym data:', { id: gymId, name: 'Unknown Gym', code: 'N/A' });
              } else if (gymData) {
                console.log('Gym data fetched successfully from metadata:', gymData);
                setGymData(gymData);
                console.log('Gym data state updated:', gymData);
              }
            } else {
              console.error('No gym_id found in either user profile or user metadata');
            }
          }
         
          lastFetchedUserIdRef.current = user.id;
          return;
        } catch (error) {
          console.error(`Error fetching user profile on attempt ${attempt}:`, error);
          if (attempt === retries) {
            console.error('All retries exhausted for user profile fetch, falling back to user metadata...');
            if (user.user_metadata) {
              setProfile({
                id: user.id,
                first_name: user.user_metadata.first_name || 'Unknown',
                last_name: user.user_metadata.last_name || 'User',
                role: user.user_metadata.role || null,
                avatar_url: null,
                gym_id: user.user_metadata.gym_id
              });
              console.log('Set fallback profile from user metadata:', {
                id: user.id,
                first_name: user.user_metadata.first_name || 'Unknown',
                last_name: user.user_metadata.last_name || 'User',
                role: user.user_metadata.role || null,
                avatar_url: null,
                gym_id: user.user_metadata.gym_id
              });
            } else {
              console.error('No user metadata available for fallback');
              setProfile(null);
            }
            
            if (user.user_metadata?.gym_id && !gymData) {
              const gymId = user.user_metadata.gym_id;
              console.log(`Final fallback to user metadata gym_id: ${gymId}`);
              
              const { data: gymData, error: gymError } = await fetchGymDataWithRetry(gymId);
              if (gymError) {
                console.error('Failed to fetch gym data from metadata fallback after all retries:', gymError);
                setGymData({ id: gymId, name: 'Unknown Gym', code: 'N/A' });
                console.log('Set fallback gym data:', { id: gymId, name: 'Unknown Gym', code: 'N/A' });
              } else if (gymData) {
                console.log('Gym data fetched successfully from metadata fallback:', gymData);
                setGymData(gymData);
                console.log('Gym data state updated:', gymData);
              }
            } else {
              console.error('No gym_id found in user metadata for final fallback');
            }
            
            lastFetchedUserIdRef.current = user.id;
          } else {
            console.log(`Retrying after ${delay}ms...`);
            await new Promise(resolve => setTimeout(resolve, delay));
          }
        }
      }
    } catch (error) {
      console.error('Error fetching user profile after all retries:', error);
    } finally {
      isFetchingRef.current = false;
    }
  };

  const refreshProfile = useCallback(async () => {
    console.log('Manually refreshing profile data');
    if (!user) {
      console.log('Cannot refresh profile: No authenticated user');
      return;
    }
    
    if (isFetchingRef.current) {
      console.log('Profile fetch already in progress, waiting for it to complete');
      return;
    }
    
    isFetchingRef.current = true;
    try {
      await fetchUserProfile(user);
      console.log('Profile data refreshed');
    } catch (error) {
      console.error('Error refreshing profile:', error);
    } finally {
      isFetchingRef.current = false;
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
      console.log('Starting signup process, isSigningUp set to true');
      
      // Generate gym_id if gymName is provided
      let gymId = null;
      if (userData.gymName) {
        console.log('Creating gym with name:', userData.gymName);
        try {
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
        } catch (gymError) {
          console.error('Failed to create gym:', gymError);
          toast({
            variant: 'destructive',
            title: 'Gym Creation Failed',
            description: 'Failed to create gym. Please try again.',
          });
          setIsSigningUp(false);
          return { success: false, error: 'Failed to create gym' };
        }
      }
      
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            ...userData,
            role: 'admin',
            gym_id: gymId, // Ensure gym_id is set in metadata
          },
          emailRedirectTo: `${window.location.origin}/`,
        },
      });

      if (error) throw error;
      
      console.log('Signup response:', data);
      
      if (!data.session) {
        console.log('No session returned after signup. Email confirmation might be enabled.');
        setIsSigningUp(false);
        return { success: true };
      }
      
      console.log('User signed up and authenticated successfully');
      
      const userId = data.user.id;
      
      console.log('Adding delay to ensure auth trigger has time to create user record...');
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const { data: existingUser, error: userCheckError } = await supabase
        .from('users')
        .select('id, gym_id')
        .eq('id', userId)
        .maybeSingle();
        
      if (userCheckError) {
        console.error('Error checking user existence:', userCheckError);
      }
      
      if (!existingUser) {
        console.log('Creating user record in users table');
        const { error: createUserError } = await supabase
          .from('users')
          .insert({
            id: userId,
            first_name: userData.first_name,
            last_name: userData.last_name,
            email: email,
            role: 'admin'
          });
          
        if (createUserError) {
          console.error('Error creating user record:', createUserError);
          toast({
            variant: 'destructive',
            title: 'Error',
            description: 'Failed to create user record. Please try again.',
          });
          throw createUserError;
        }
        
        console.log('User record created successfully, waiting for it to be available...');
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
      
      if (userData.gymName) {
        const gymCode = generateRandomCode(8);
        const staffSignupCode = generateRandomCode(6);
        const parentSignupCode = generateRandomCode(6);
        
        console.log('Generated codes:', {
          gymCode,
          staffSignupCode,
          parentSignupCode
        });
        
        const { data: gym, error: gymError } = await supabase
          .from('gyms')
          .insert([{ 
            name: userData.gymName,
            code: gymCode,
            signup_code: staffSignupCode,
            parent_signup_code: parentSignupCode,
            created_by: userId 
          }])
          .select()
          .single();
        
        if (gymError) {
          console.error('Error creating gym:', gymError);
          toast({
            variant: 'destructive',
            title: 'Error',
            description: 'Failed to create your gym. Please try again.',
          });
          throw gymError;
        }
        
        console.log('Gym created successfully:', gym);
        
        const { data: gymCheck, error: gymCheckError } = await supabase
          .from('gyms')
          .select('code, signup_code, parent_signup_code')
          .eq('id', gym.id)
          .single();
          
        if (gymCheckError) {
          console.error('Error verifying gym codes:', gymCheckError);
        } else {
          console.log('Gym codes in database:', gymCheck);
        }
        
        let updateAttempts = 0;
        const maxUpdateAttempts = 3;
        let updateSuccess = false;
        
        while (!updateSuccess && updateAttempts < maxUpdateAttempts) {
          updateAttempts++;
          console.log(`Attempting to update user with gym_id (attempt ${updateAttempts}/${maxUpdateAttempts})...`);
          
          const { data: updatedUser, error: userError } = await supabase
            .from('users')
            .update({ 
              gym_id: gym.id,
              role: 'admin'
            })
            .eq('id', userId)
            .select();
          
          if (userError) {
            console.error(`Error updating user with gym_id (attempt ${updateAttempts}):`, userError);
            console.error('Error details:', userError.details);
            console.error('Error message:', userError.message);
            
            if (updateAttempts < maxUpdateAttempts) {
              console.log(`Waiting before retry ${updateAttempts + 1}...`);
              await new Promise(resolve => setTimeout(resolve, 2000 * updateAttempts));
            } else {
              toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Failed to associate your account with the gym. Please try again.',
              });
              throw userError;
            }
          } else {
            console.log('User updated with gym_id:', updatedUser);
            updateSuccess = true;
            
            const { error: metadataError } = await supabase.auth.updateUser({
              data: { gym_id: gym.id }
            });
            
            if (metadataError) {
              console.error('Error updating user metadata with gym_id:', metadataError);
            } else {
              console.log('User metadata updated with gym_id:', gym.id);
            }
          }
        }
        
        // Final profile refresh to ensure we have the latest data including gym_id
        await refreshProfile();
      }
      
      toast({
        title: 'Sign Up Successful',
        description: 'Your account has been created successfully.',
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
      console.log('Signup process complete, isSigningUp set to false');
    }
  };

  const signOut = async () => {
    console.log('Signing out user');
    try {
      const userRole = profile?.role || user?.user_metadata?.role || 'staff'; // Default to staff if role is undefined
      console.log(`User role before logout: ${userRole}`);
      
      setUser(null);
      setProfile(null);
      setGymData(null);
      setSession(null);
      hasSignedInRef.current = false;
      hasAuthenticatedSession = false;
      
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
      
      // Role-based redirect
      const redirectPath = userRole === 'parent' ? '/parent/auth' : userRole === 'admin' ? '/admin/auth' : '/staff/auth';
      console.log(`Redirecting to ${redirectPath} based on user role`);
      
      navigate(redirectPath);
      toast({
        title: 'Signed Out',
        description: 'You have been successfully signed out.',
      });
      
      return;
    } catch (error: any) {
      console.error('Error in signOut function:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'An error occurred during sign out.',
      });
      throw error;
    }
  };

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state changed:', event, session?.user?.id || 'No session');
        if (session?.user?.user_metadata) {
          console.log('User metadata in auth state change:', JSON.stringify(session.user.user_metadata));
        }
        
        // Only update session on non-null sessions or SIGNED_OUT events
        if (session) {
          setSession(session);
          setUser(session.user);
          hasSignedInRef.current = true;
          hasAuthenticatedSession = true;
        } else if (event === 'SIGNED_OUT') {
          setSession(null);
          setUser(null);
          setProfile(null);
          hasSignedInRef.current = false;
          hasAuthenticatedSession = false;
        } else if (event === 'INITIAL_SESSION' && !session && !hasSignedInRef.current && !hasAuthenticatedSession) {
          // Only set null on INITIAL_SESSION if we haven't previously signed in and we don't have a global authenticated state
          setSession(null);
          setUser(null);
          setProfile(null);
        }

        setLoading(false);

        if (session?.user) {
          if (isSigningUp) {
            console.log(`Signup in progress for user ${session.user.id}, delaying profile fetch.`);
            return;
          }
          
          if (lastFetchedUserIdRef.current === session.user.id || isFetchingRef.current) {
            console.log(`Profile already fetched or fetch in progress for user ${session.user.id}, skipping fetch.`);
            return;
          }

          setTimeout(() => {
            if (!isSigningUp) {
              fetchUserProfile(session.user);
            }
          }, 0);
        } else if (event === 'SIGNED_OUT') {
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
        
        if (session) {
          setSession(session);
          setUser(session.user);
          hasSignedInRef.current = true;
          hasAuthenticatedSession = true;
        }
        
        setLoading(false);
        
        if (session?.user && !isSigningUp && lastFetchedUserIdRef.current !== session.user.id && !isFetchingRef.current) {
          setTimeout(() => {
            if (!isSigningUp) {
              fetchUserProfile(session.user);
            }
          }, 0);
        }
      } catch (error) {
        console.error('Error initializing auth:', error);
      } finally {
        setInitialized(true);
      }
    };

    initializeAuth();

    return () => {
      subscription.unsubscribe();
    };
  }, [isSigningUp]);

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
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
