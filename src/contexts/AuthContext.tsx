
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

  const signUp = async (
    email: string, 
    password: string, 
    firstName: string, 
    lastName: string, 
    portalType: AuthPortalType = 'default'
  ) => {
    try {
      setLoading(true);
      
      // 1. Create the auth user first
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

      if (!data.user) {
        toast({
          title: "Sign up failed",
          description: "No user data returned",
          variant: "destructive",
        });
        return false;
      }

      // 2. Create the profile entry manually to avoid relying on triggers
      try {
        const { error: profileError } = await supabase
          .from('profiles')
          .insert({ 
            id: data.user.id,
            first_name: firstName,
            last_name: lastName,
            portal_type: portalType,
            role: 'user'
          })
          .select()
          .single();
          
        if (profileError) {
          // If profile insert failed, try update in case it was already created by a trigger
          const { error: updateError } = await supabase
            .from('profiles')
            .update({ 
              first_name: firstName,
              last_name: lastName,
              portal_type: portalType
            })
            .eq('id', data.user.id);
            
          if (updateError) {
            console.error('Error creating/updating profile:', updateError);
            // We continue anyway since the auth user was created
          }
        }
        
      } catch (profileError) {
        console.error('Error handling profile:', profileError);
        // Continue anyway - the auth user was created
      }
      
      // 3. If it's a staff user, create a staff profile
      if (portalType === 'staff') {
        try {
          const { error: staffError } = await supabase
            .from('staff_profiles')
            .insert({ 
              id: data.user.id 
            });
            
          if (staffError) {
            console.error('Error creating staff profile:', staffError);
            // Continue anyway - the auth user and profile were created
          }
        } catch (staffError) {
          console.error('Error handling staff profile:', staffError);
          // Continue anyway - the auth user and profile were created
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
