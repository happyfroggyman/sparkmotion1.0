// ZNE - 08/30/2025
import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { getSupabase } from '@/lib/supabaseClient';
import { Session, User } from '@supabase/supabase-js';
import { useToast } from '@/hooks/use-toast';
import { User as AppUser, Gym, UserRole } from '@/types/supabase';

const supabase = getSupabase();

// ZNE constant
const zneIdentifier = 'ZNE-AUTH-CONTEXT-2025';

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
  setProfile: (profile: UserProfile | null) => void;
  setLoading: (loading: boolean) => void;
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
  const [showTutorial, setShowTutorial] = useState(false);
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

  const pollForMetadataUpdate = async (user: User, expectedGymId?: string) => {
    console.log('Polling for metadata update, expectedGymId:', expectedGymId);
    let attempts = 0;
    const maxAttempts = 15; // Increased from 10
    
    while (attempts < maxAttempts) {
      console.log(`Profile gym_id check attempt ${attempts + 1}: polling for metadata confirmation`);
      
      const { data: currentSession } = await supabase.auth.getSession();
      const currentUserDataGymId = currentSession?.session?.user?.user_metadata?.gym_id;
      const metadataGymId = user.user_metadata?.gym_id;
      
      const finalGymId = currentUserDataGymId || metadataGymId || expectedGymId;
      
      console.log(`Profile gym_id check attempt ${attempts + 1}:`, {
        currentUserDataGymId,
        metadataGymId,
        finalGymId,
        userId: user.id
      });
      
      if (finalGymId) {
        console.log(`Gym_id found after ${attempts + 1} attempts:`, finalGymId);
        return finalGymId;
      }
      
      attempts++;
      if (attempts < maxAttempts) {
        const delay = 300 * Math.pow(1.5, attempts - 1); // Exponential backoff: 300ms, 450ms, 675ms...
        console.log(`No gym_id found, retrying in ${delay}ms... (attempt ${attempts}/${maxAttempts})`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
    
    console.error('CRITICAL: No gym_id found after all retries, user may need to contact support');
    console.log('Setting loading to false, dashboard can now render');
    return null;
  };

  const fetchUserProfile = async (user: User, retries = 3, delay = 2000) => {
    try {
      if (isFetchingRef.current) {
        console.log(`Profile fetch already in progress for user ${user.id}, waiting for it to complete.`);
        return;
      }

      isFetchingRef.current = true;
      console.log('Starting user profile fetch for user:', user.id);
      
      // PRIORITY: First, try to get gym_id from user metadata and set profile immediately
      let gymId = user.user_metadata?.gym_id;
      console.log('Initial gym_id from metadata:', gymId);

      // If no gym_id, poll for it (handling race condition from admin signup)
      if (!gymId) {
        console.log('No gym_id in metadata, polling for update...');
        gymId = await pollForMetadataUpdate(user);
        
        if (!gymId) {
          console.log('No gym_id in metadata, attempting to fix...');
          try {
            const { data: fixResult, error: fixError } = await supabase.functions.invoke('fix-user-metadata');
            if (!fixError && fixResult?.success) {
              console.log('Successfully fixed user metadata:', fixResult);
              const { data: refreshedSession } = await supabase.auth.refreshSession();
              gymId = refreshedSession.user?.user_metadata?.gym_id;
              console.log('Updated gym_id after metadata fix:', gymId);
            }
          } catch (fixError) {
            console.error('Failed to fix user metadata:', fixError);
          }
        }
      }

      // Always set profile immediately with metadata to prevent "No gym ID" errors
      if (user.user_metadata) {
        console.log('Setting profile immediately from user metadata to prevent loading errors');
        const metadataProfile = {
          id: user.id,
          first_name: user.user_metadata.first_name || '',
          last_name: user.user_metadata.last_name || '',
          role: user.user_metadata.role || 'parent',
          avatar_url: null,
          gym_id: gymId,
          is_new_user: false
        };
        
        console.log('Initial profile set from metadata:', metadataProfile);
        setProfile(metadataProfile);
        setLoading(false); // Set loading to false immediately when we have metadata
        
        // Fetch gym data in parallel if we have gym_id
        if (gymId) {
          console.log(`Fetching gym data for gym_id: ${gymId}`);
          const gymPromise = fetchGymDataWithRetry(gymId);
          gymPromise.then(({ data: gymData, error: gymError }) => {
            if (gymError) {
              console.error('Failed to fetch gym data:', gymError);
              const fallbackGymName = user?.user_metadata?.gym_name || 'Unknown Gym';
              console.log('Using fallback gym name from metadata:', fallbackGymName);
              setGymData({ id: gymId, name: fallbackGymName, code: 'N/A' });
            } else if (gymData) {
              console.log('Gym data fetched successfully:', gymData);
              setGymData(gymData);
            }
          });
        }
      }

      console.log('Adding delay before fetching user profile to avoid rate limiting...');
      await new Promise(resolve => setTimeout(resolve, 250));

      // Now try to enhance the profile with database data (with retries)
      for (let attempt = 1; attempt <= retries; attempt++) {
        try {
          console.log(`Fetching user profile from database, attempt ${attempt} of ${retries} for user ID: ${user.id}`);
          
          const fetchPromise = supabase
            .from('users')
            .select('*, is_new_user')
            .eq('id', user.id)
            .maybeSingle();

          const { data: userData, error: userError } = await Promise.race([
            fetchPromise,
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error('Fetch user profile timed out after 30 seconds')), 30000)
            ),
          ]);

          if (userError) {
            console.log(`User fetch error on attempt ${attempt}:`, {
              code: userError.code,
              message: userError.message,
              details: userError.details
            });
            
            // Handle infinite recursion error by keeping the metadata profile
            if (userError.code === '42P17') {
              console.warn('Infinite recursion detected in RLS policy, keeping metadata profile');
              if (gymId) {
                toast({
                  title: 'Profile Loaded',
                  description: 'Profile loaded using cached data. Please refresh if you experience issues.',
                });
                return; // Keep the metadata-based profile
              }
            }
            
            if (userError.code === 'PGRST116' && attempt < retries) {
              console.log(`User profile not found on attempt ${attempt}, retrying in ${delay}ms...`);
              await new Promise(resolve => setTimeout(resolve, delay));
              continue;
            }
           
            throw userError;
          }

          if (userData?.gym_id === null && attempt < retries && isSigningUp) {
            console.log(`User profile found but gym_id is null on attempt ${attempt}, retrying in ${delay}ms...`);
            await new Promise(resolve => setTimeout(resolve, delay));
            continue;
          }

          console.log('User profile fetched successfully from database:', userData);
          
          // Merge database data with existing profile, keeping gym_id from metadata if database doesn't have it
          const finalGymId = userData?.gym_id || gymId;
          
          if (!finalGymId) {
            console.error('Critical error: No gym_id found in profile or metadata', {
              userData,
              gymIdFromMetadata: gymId,
              userMetadata: user.user_metadata
            });
            
            // Ensure loading is set to false even if no gym_id found
            console.log('Setting loading to false, dashboard can now render');
            setLoading(false);
            
            toast({
              variant: 'destructive',
              title: 'Profile Error',
              description: 'No gym ID found. Please contact support or try signing in again.',
            });
          }
          
          if (userData) {
            const enhancedProfile = {
              id: userData.id,
              first_name: userData.first_name,
              last_name: userData.last_name,
              role: userData.role,
              avatar_url: null,
              gym_id: finalGymId,
              is_new_user: userData.is_new_user
            };
            
            console.log('Updating profile with database data:', enhancedProfile);
            setProfile(enhancedProfile);

            // If we have gym_id but no gym data yet, fetch it
            if (finalGymId && !gymData) {
              console.log(`Fetching gym data for gym_id: ${finalGymId}`);
              const { data: fetchedGymData, error: gymError } = await fetchGymDataWithRetry(finalGymId);
               if (gymError) {
                 console.error('Failed to fetch gym data:', gymError);
                 const fallbackGymName = user?.user_metadata?.gym_name || 'Unknown Gym';
                 console.log('Using fallback gym name from metadata:', fallbackGymName);
                 setGymData({ id: finalGymId, name: fallbackGymName, code: 'N/A' });
               } else if (fetchedGymData) {
                console.log('Gym data fetched successfully:', fetchedGymData);
                setGymData(fetchedGymData);
              }
            }
          }
         
          lastFetchedUserIdRef.current = user.id;
          return;
        } catch (error) {
          console.error(`Error fetching user profile on attempt ${attempt}:`, error);
          if (attempt === retries) {
            console.error('All retries exhausted for user profile fetch, using metadata profile if available...');
            
            // If we already have a profile from metadata, keep it
            if (gymId && user.user_metadata) {
              console.log('Keeping metadata-based profile after database fetch failed');
              const fallbackGymId = gymId || user.user_metadata?.gym_id;
              
              const fallbackProfile = {
                id: user.id,
                first_name: user.user_metadata.first_name || 'Unknown',
                last_name: user.user_metadata.last_name || 'User',
                role: user.user_metadata.role || null,
                avatar_url: null,
                gym_id: fallbackGymId
              };
              
              console.log('Confirming fallback profile:', fallbackProfile);
              setProfile(fallbackProfile);
              
              // Ensure gym data is available for fallback profile
              if (fallbackGymId && !gymData) {
                const { data: fallbackGymData, error: gymError } = await fetchGymDataWithRetry(fallbackGymId);
                 if (gymError) {
                   console.error('Failed to fetch gym data for fallback:', gymError);
                   const fallbackGymName = user?.user_metadata?.gym_name || 'Unknown Gym';
                   console.log('Using fallback gym name from metadata for fallback profile:', fallbackGymName);
                   setGymData({ id: fallbackGymId, name: fallbackGymName, code: 'N/A' });
                 } else if (fallbackGymData) {
                  console.log('Gym data fetched for fallback:', fallbackGymData);
                  setGymData(fallbackGymData);
                }
              }
            } else {
              console.error('No user metadata available for fallback');
              setProfile(null);
              toast({
                variant: 'destructive',
                title: 'Profile Error',
                description: 'Unable to load user profile. Please try refreshing the page.',
              });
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
    let isMounted = true;
    
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!isMounted) return;
        
        console.log('Auth state changed:', event, session?.user?.id || 'No session');
        if (session?.user?.user_metadata) {
          console.log('User metadata in auth state change:', JSON.stringify(session.user.user_metadata));
        }
        
        // Handle authenticated sessions
        if (session?.user) {
          hasAuthenticatedSession = true;
          setSession(session);
          setUser(session.user);
          hasSignedInRef.current = true;
          
          // Keep loading true while we fetch profile data and ensure gym_id is available
          if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') {
            // Check if we already have gym_id in metadata before setting loading
            const hasGymId = session.user.user_metadata?.gym_id;
            if (!hasGymId) {
              setLoading(true);
            }
            
            if (isSigningUp) {
              console.log(`Signup in progress for user ${session.user.id}, delaying profile fetch.`);
              return;
            }
            
            if (lastFetchedUserIdRef.current !== session.user.id && !isFetchingRef.current) {
              console.log('Fetching profile for authenticated user...');
              await fetchUserProfile(session.user);
              
              // Only wait for gym_id if we don't already have it from metadata
              if (!hasGymId) {
                console.log('Ensuring gym_id is available before proceeding...');
                let retryCount = 0;
                const maxRetries = 10;
                const retryDelay = 300;
                
                while (retryCount < maxRetries) {
                  // First priority: Check for updated metadata
                  const { data: refreshedSession } = await supabase.auth.getSession();
                  const currentMetadataGymId = refreshedSession?.session?.user?.user_metadata?.gym_id;
                  
                  // Second priority: Check database
                  const { data: currentUserData } = await supabase
                    .from('users')
                    .select('gym_id')
                    .eq('id', session.user.id)
                    .maybeSingle();
                  
                  const finalGymId = currentMetadataGymId || currentUserData?.gym_id;
                  
                  console.log(`Profile gym_id check attempt ${retryCount + 1}:`, {
                    currentUserDataGymId: currentUserData?.gym_id,
                    metadataGymId: currentMetadataGymId,
                    finalGymId,
                    userId: session.user.id
                  });
                  
                  if (finalGymId) {
                    console.log('gym_id is available, updating profile and allowing dashboard to load');
                    
                    // Update user object with latest metadata
                    if (currentMetadataGymId && currentMetadataGymId !== session.user.user_metadata?.gym_id) {
                      console.log('Updating user object with latest metadata');
                      setUser(refreshedSession?.session?.user || session.user);
                    }
                    
                    // Ensure profile has the gym_id
                    if (profile && !profile.gym_id) {
                      setProfile(prev => prev ? { ...prev, gym_id: finalGymId } : null);
                    }
                    
                    break;
                  }
                  
                  // If no gym_id, wait and retry with exponential backoff
                  const actualDelay = retryDelay * Math.pow(1.2, retryCount);
                  console.log(`No gym_id found, retrying in ${actualDelay}ms... (attempt ${retryCount + 1}/${maxRetries})`);
                  await new Promise(resolve => setTimeout(resolve, actualDelay));
                  retryCount++;
                  
                  // Try to refresh profile every few attempts
                  if (retryCount % 3 === 0) {
                    console.log('Attempting to refresh profile...');
                    await fetchUserProfile(session.user);
                  }
                }
                
                // Final check - log error if still no gym_id after retries
                if (retryCount >= maxRetries) {
                  console.error('CRITICAL: No gym_id found after all retries, user may need to contact support');
                }
              }
              
              // Only set loading to false after profile fetch is complete and gym_id checks are done
              if (isMounted) {
                console.log('Setting loading to false, dashboard can now render');
                setLoading(false);
              }
            } else {
              // For token refresh events, don't fetch profile again
              console.log('Token refresh event, not fetching profile again');
            }
          } else if (event === 'USER_UPDATED') {
            console.log('User metadata updated, refreshing user object');
            setUser(session.user);
            
            // Check if gym_id was added to metadata
            const newGymId = session.user.user_metadata?.gym_id;
            if (newGymId && profile && !profile.gym_id) {
              console.log('gym_id found in updated metadata, updating profile');
              setProfile(prev => prev ? { ...prev, gym_id: newGymId } : null);
              setLoading(false);
            }
          }
        }
        // Handle sign out
        else if (event === 'SIGNED_OUT') {
          hasAuthenticatedSession = false;
          hasSignedInRef.current = false;
          
          if (isMounted) {
            setSession(null);
            setUser(null);
            setProfile(null);
            setGymData(null);
            setLoading(false);
          }
          
          lastFetchedUserIdRef.current = null;
          isFetchingRef.current = false;
        } 
        // Handle initial session check with no session
        else if (event === 'INITIAL_SESSION' && !session) {
          if (!hasAuthenticatedSession && isMounted) {
            setSession(null);
            setUser(null);
            setProfile(null);
            setGymData(null);
            setLoading(false);
          }
        }
      }
    );

    const initializeAuth = async () => {
      try {
        if (initialized) return;
        
        console.log('Initializing auth...');
        const { data: { session } } = await supabase.auth.getSession();
        console.log('Initial session check:', session?.user?.id || 'No session');
        
        if (session?.user?.user_metadata) {
          console.log('User metadata in initial session:', JSON.stringify(session.user.user_metadata));
        }
        
        if (session?.user) {
          console.log('Found existing session, will trigger auth state change');
          hasAuthenticatedSession = true;
        } else {
          console.log('No existing session found');
          if (isMounted) {
            setLoading(false);
          }
        }
      } catch (error) {
        console.error('Error initializing auth:', error);
        if (isMounted) {
          setLoading(false);
        }
      } finally {
        if (isMounted) {
          setInitialized(true);
        }
      }
    };

    initializeAuth();

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [isSigningUp, initialized]);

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
        setProfile,
        setLoading,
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
