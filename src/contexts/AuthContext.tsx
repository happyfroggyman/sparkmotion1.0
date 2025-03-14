
import React, { createContext, useContext, useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { AuthPortalType } from '@/types/auth';

type Profile = {
  id: string;
  first_name: string;
  last_name: string;
  avatar_url: string | null;
  role: string;
  portal_type: AuthPortalType;
};

type AuthContextType = {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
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
  const [profile, setProfile] = useState<Profile | null>(null);
  const [portalType, setPortalType] = useState<AuthPortalType>('default');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  useEffect(() => {
    // Set initial session and user
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id);
      }
      setLoading(false);
    });

    // Listen for auth changes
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
        .single();

      if (error) {
        console.error('Error fetching profile:', error);
        return;
      }

      // Validate portal_type is a valid AuthPortalType
      const validPortalType = validatePortalType(data.portal_type);
      
      setProfile({
        ...data,
        portal_type: validPortalType
      });
      
      setPortalType(validPortalType);
      
      // Redirect based on portal type if needed
      if (location.pathname === '/dashboard') {
        if (validPortalType === 'staff') {
          navigate('/staff-portal');
        }
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  };

  // Helper function to validate portal_type
  const validatePortalType = (type: string): AuthPortalType => {
    const validTypes: AuthPortalType[] = ['default', 'staff', 'parent'];
    return validTypes.includes(type as AuthPortalType) 
      ? (type as AuthPortalType) 
      : 'default';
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
      
      // Sign up the user with portal_type in metadata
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
        toast({
          title: "Sign up failed",
          description: error.message,
          variant: "destructive",
        });
        return false;
      }

      // Update profile with portal type
      if (data.user) {
        const { error: profileError } = await supabase
          .from('profiles')
          .update({ 
            portal_type: portalType,
            first_name: firstName,
            last_name: lastName
          })
          .eq('id', data.user.id);
          
        if (profileError) {
          console.error('Error updating profile portal type:', profileError);
        }
        
        // For staff profiles, our trigger will automatically create an entry in staff_profiles
        // But we can check and create one manually if needed
        if (portalType === 'staff') {
          // Check if staff profile exists
          const { data: staffProfileData, error: staffCheckError } = await supabase
            .from('staff_profiles')
            .select('id')
            .eq('id', data.user.id)
            .maybeSingle();
            
          if (staffCheckError) {
            console.error('Error checking staff profile:', staffCheckError);
          }
          
          // If staff profile doesn't exist, create it
          if (!staffProfileData) {
            const { error: createStaffError } = await supabase
              .from('staff_profiles')
              .insert({ id: data.user.id });
              
            if (createStaffError) {
              console.error('Error creating staff profile:', createStaffError);
            }
          }
        }
      }

      toast({
        title: "Account created",
        description: `Welcome to SparkMotion ${portalType !== 'default' ? portalType + ' portal' : ''}!`,
      });
      
      return true;
    } catch (error: any) {
      toast({
        title: "Sign up failed",
        description: error.message,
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

      // Set the portal type for this session
      setPortalType(portalType);

      // Fetch profile to get actual portal type
      if (data.user) {
        await fetchProfile(data.user.id);
      }

      toast({
        title: "Logged in",
        description: `Welcome back to SparkMotion ${portalType !== 'default' ? portalType + ' portal' : ''}!`,
      });
      
      // Redirect staff users to staff portal right after login
      if (portalType === 'staff') {
        navigate('/staff-portal');
      } else {
        // For other users, redirect to dashboard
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
      
      // Reset portal type on sign out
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
