import React, { createContext, useContext, useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { AuthPortalType, UserProfile } from '@/types/auth';

type AuthContextType = {
  session: Session | null;
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  portalType: AuthPortalType;
  signUp: (email: string, password: string, firstName: string, lastName: string, portalType: AuthPortalType) => Promise<boolean>;
  signIn: (email: string, password: string, portalType: AuthPortalType) => Promise<boolean>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [portalType, setPortalType] = useState<AuthPortalType>('default');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id);
      }
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        if (session?.user) {
          fetchProfile(session.user.id);
        } else {
          setProfile(null);
        }
        setLoading(false);
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const fetchProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error) {
        console.error('Error fetching profile:', error);
        return;
      }

      if (!data) {
        console.error('No profile found for user:', userId);
        return;
      }

      const validPortalType = validatePortalType(data.portal_type);
      
      setProfile({
        ...data,
        portal_type: validPortalType
      });
      
      setPortalType(validPortalType);
      
      if (location.pathname === '/dashboard') {
        if (validPortalType === 'staff') {
          navigate('/staff-portal');
        }
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  };

  const validatePortalType = (type: string): AuthPortalType => {
    const validTypes: AuthPortalType[] = ['default', 'staff', 'parent'];
    return validTypes.includes(type as AuthPortalType) 
      ? (type as AuthPortalType) 
      : 'default';
  };

  const createProfileDirectly = async (userId: string, firstName: string, lastName: string, portalType: AuthPortalType) => {
    try {
      console.log('Creating profile directly for:', userId, firstName, lastName, portalType);
      
      // Check if profile already exists
      const { data: existingProfile, error: checkError } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', userId)
        .maybeSingle();
      
      if (checkError) {
        console.error('Error checking existing profile:', checkError);
      }
      
      // Insert or update the profile
      if (!existingProfile) {
        const { error: insertError } = await supabase
          .from('profiles')
          .insert({
            id: userId,
            first_name: firstName,
            last_name: lastName,
            portal_type: portalType,
            role: 'user'
          });
          
        if (insertError) {
          console.error('Error inserting profile:', insertError);
          return false;
        }
        console.log('Profile created successfully via insert');
      } else {
        // Update existing profile
        const { error: updateError } = await supabase
          .from('profiles')
          .update({
            first_name: firstName,
            last_name: lastName,
            portal_type: portalType
          })
          .eq('id', userId);
          
        if (updateError) {
          console.error('Error updating profile:', updateError);
          return false;
        }
        console.log('Profile updated successfully');
      }
      
      return true;
    } catch (error) {
      console.error('Error in createProfileDirectly:', error);
      return false;
    }
  };
  
  const createStaffProfileDirectly = async (userId: string) => {
    try {
      console.log('Creating staff profile directly for:', userId);
      
      // Check if staff profile already exists
      const { data: existingStaffProfile, error: checkError } = await supabase
        .from('staff_profiles')
        .select('id')
        .eq('id', userId)
        .maybeSingle();
        
      if (checkError) {
        console.error('Error checking existing staff profile:', checkError);
      }
      
      // Only insert if it doesn't exist
      if (!existingStaffProfile) {
        const { error: insertError } = await supabase
          .from('staff_profiles')
          .insert({ id: userId });
          
        if (insertError) {
          console.error('Error inserting staff profile:', insertError);
          return false;
        }
      }
      
      return true;
    } catch (error) {
      console.error('Error in createStaffProfileDirectly:', error);
      return false;
    }
  };

  const signUp = async (
    email: string, 
    password: string, 
    firstName: string, 
    lastName: string, 
    portalType: AuthPortalType = 'default'
  ) => {
    try {
      setLoading(true);
      console.log('Starting signup process for:', email, firstName, lastName, portalType);
      
      // Try a simplified signup approach first - just create the auth user
      const { data, error } = await supabase.auth.signUp({ 
        email, 
        password,
        options: {
          data: {
            first_name: firstName,
            last_name: lastName,
            portal_type: portalType
          }
        }
      });
      
      if (error) {
        console.error('Auth signup error:', error);
        toast({
          title: "Sign up failed",
          description: error.message,
          variant: "destructive",
        });
        return false;
      }

      if (!data.user) {
        console.error('No user data returned from auth signup');
        toast({
          title: "Sign up failed",
          description: "No user data returned",
          variant: "destructive",
        });
        return false;
      }

      console.log('User created successfully:', data.user.id);

      // Let's directly handle all profile creation here to bypass any potential trigger issues
      try {
        // 1. Create the profile directly
        const profileCreated = await createProfileDirectly(
          data.user.id, 
          firstName, 
          lastName, 
          portalType
        );
        
        if (!profileCreated) {
          console.warn('Could not create profile, but auth user was created');
        } else {
          console.log('Profile created successfully');
          
          // 2. If it's a staff user, create a staff profile directly
          if (portalType === 'staff') {
            const staffProfileCreated = await createStaffProfileDirectly(data.user.id);
            if (!staffProfileCreated) {
              console.warn('Could not create staff profile, but auth user was created');
            } else {
              console.log('Staff profile created successfully');
            }
          }
        }
      } catch (profileError: any) {
        console.error('Error creating additional profile data:', profileError);
        // We don't want to fail the signup if just the additional data fails
      }
      
      toast({
        title: "Account created",
        description: `Welcome to SparkMotion ${portalType !== 'default' ? portalType + ' portal' : ''}!`,
      });
      
      return true;
    } catch (error: any) {
      console.error('Unexpected error during signup:', error);
      toast({
        title: "Sign up failed",
        description: error.message || "An unexpected error occurred",
        variant: "destructive",
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  const signIn = async (
    email: string, 
    password: string, 
    portalType: AuthPortalType = 'default'
  ) => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      
      if (error) {
        toast({
          title: "Login failed",
          description: error.message,
          variant: "destructive",
        });
        return false;
      }

      setPortalType(portalType);

      if (data.user) {
        // Update user's portal type if different from selected one
        try {
          const { data: profileData, error: profileError } = await supabase
            .from('profiles')
            .select('portal_type')
            .eq('id', data.user.id)
            .maybeSingle();

          if (!profileError && profileData && profileData.portal_type !== portalType) {
            const { error: updateError } = await supabase
              .from('profiles')
              .update({ portal_type: portalType })
              .eq('id', data.user.id);
              
            if (updateError) {
              console.error('Error updating portal type:', updateError);
            }
          }
          
          await fetchProfile(data.user.id);
        } catch (error) {
          console.error('Error handling profile in login:', error);
        }
      }

      toast({
        title: "Logged in",
        description: `Welcome back to SparkMotion ${portalType !== 'default' ? portalType + ' portal' : ''}!`,
      });
      
      if (portalType === 'staff') {
        navigate('/staff-portal');
      } else {
        navigate('/dashboard');
      }
      
      return true;
    } catch (error: any) {
      toast({
        title: "Login failed",
        description: error.message,
        variant: "destructive",
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    try {
      setLoading(true);
      
      const { error } = await supabase.auth.signOut();
      
      if (error) {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
        return;
      }
      
      setPortalType('default');
      navigate('/');
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        loading,
        portalType,
        signUp,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
