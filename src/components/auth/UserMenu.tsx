
import { useState, useMemo, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { getAvatarUrlWithFallback, getInitialsFromFullName, handleAvatarError as utilsHandleAvatarError } from '@/utils/avatarUtils';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { LogOut, User, Settings } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export function UserMenu() {
  const { user, profile, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  if (!user) return null;

  // Get user initials for avatar fallback
  const getInitials = () => {
    return getInitialsFromFullName(`${profile?.first_name || ''} ${profile?.last_name || ''}`.trim() || user?.email || 'User');
  };

  const handleAvatarError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const userName = `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim() || user?.email || 'User';
    utilsHandleAvatarError(e, userName);
  };

  // Avatar resolution: prefer users.avatar_url if available, then profile, then metadata
  const name = `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim() || user?.email || 'User';
  const [rawAvatar, setRawAvatar] = useState<string | null>(profile?.avatar_url || user?.user_metadata?.avatar_url || null);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (!user?.id) return;
      // If we already have a full URL, keep it
      if (rawAvatar && /^https?:\/\//i.test(rawAvatar)) return;
      // Fetch from users table for the most up-to-date avatar
      const { data } = await supabase
        .from('profiles')
        .select('avatar_url')
        .eq('id', user.id)
        .maybeSingle();
      if (mounted && data?.avatar_url) setRawAvatar(data.avatar_url);
    };
    load();
    return () => { mounted = false; };
  }, [user?.id]);

  useEffect(() => {
    // Update when profile changes
    if (profile?.avatar_url) setRawAvatar(profile.avatar_url);
  }, [profile?.avatar_url]);

  const avatarUrl = useMemo(() => {
    return getAvatarUrlWithFallback(rawAvatar || profile?.avatar_url || user?.user_metadata?.avatar_url, name, 128, Date.now());
  }, [rawAvatar, profile?.avatar_url, user?.user_metadata?.avatar_url, name]);

  const handleAvatarLoadError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    utilsHandleAvatarError(e, name);
  };

  // Format display name
  const getDisplayName = () => {
    if (profile?.first_name && profile?.last_name) {
      return `${profile.first_name} ${profile.last_name}`;
    }
    return user.email || 'User';
  };

  // Handle navigation to profile tab
  const handleProfileClick = () => {
    console.log('Navigating from:', location.pathname);
    if (location.pathname.startsWith('/parent')) {
      navigate('/parent-portal?tab=profile');
    } else if (location.pathname.startsWith('/staff-portal') || location.pathname.startsWith('/staff')) {
      console.log('Navigating to staff portal account tab');
      navigate('/staff-portal?tab=account');
    } else if (location.pathname.startsWith('/admin') || location.pathname.startsWith('/dashboard') || location.pathname.startsWith('/settings')) {
      console.log('Navigating to admin settings with profile tab');
      navigate('/settings', { state: { activeTab: 'profile' } });
    } else {
      // Default fallback to parent portal
      navigate('/parent-portal?tab=profile');
    }
    setOpen(false);
  };

  // Handle navigation to settings tab
  const handleSettingsClick = () => {
    console.log('Navigating from:', location.pathname);
    if (location.pathname.startsWith('/parent')) {
      navigate('/parent-portal?tab=settings');
    } else if (location.pathname.startsWith('/staff-portal') || location.pathname.startsWith('/staff')) {
      console.log('Navigating to staff portal account tab');
      navigate('/staff-portal?tab=account');
    } else if (location.pathname.startsWith('/admin') || location.pathname.startsWith('/dashboard') || location.pathname.startsWith('/settings')) {
      console.log('Navigating to admin settings');
      navigate('/settings');
    } else {
      // Default fallback to parent portal
      navigate('/parent-portal?tab=settings');
    }
    setOpen(false);
  };

  const handleSignOut = async () => {
    console.log('Logout initiated');
    setIsLoggingOut(true);
    
    // Create a timeout promise to prevent hanging
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Logout timed out after 10 seconds')), 10000);
    });
    
    try {
      // Race between the signOut call and the timeout
      await Promise.race([
        signOut(),
        timeoutPromise
      ]);
      
      // Verify the session is cleared
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        console.warn('Session still exists after signOut! Forcing logout.');
        // Force clear by setting to null in localStorage
        localStorage.removeItem('supabase.auth.token');
      }
      
      console.log('Logout completed');
      toast({ 
        title: 'Logged out successfully',
        description: 'You have been logged out of your account'
      });
      setOpen(false);
      
      // No need to manually navigate here - AuthContext now handles the redirection
    } catch (error: any) {
      console.error('Error during logout:', error);
      toast({ 
        title: 'Logout failed', 
        description: error.message || 'There was a problem logging you out. Please try again.',
        variant: 'destructive'
      });
      
      // If it's a timeout error, we should still try to redirect to auth page
      if (error.message?.includes('timed out')) {
        console.log('Logout timed out, forcing redirect');
        // Role-based redirect handled by AuthContext now
        setIsLoggingOut(false);
      }
    } finally {
      // Always make sure to clear the logging out state
      setIsLoggingOut(false);
    }
  };

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger className="focus:outline-none">
        <Avatar className="h-9 w-9 cursor-pointer">
          <AvatarImage 
            src={avatarUrl} 
            alt={name}
            onError={handleAvatarLoadError}
          />
          <AvatarFallback>{getInitials()}</AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-medium leading-none">{getDisplayName()}</p>
            <p className="text-xs leading-none text-muted-foreground">
              {user.email}
            </p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleProfileClick}>
          <User className="mr-2 h-4 w-4" />
          <span>Profile</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleSettingsClick}>
          <Settings className="mr-2 h-4 w-4" />
          <span>Settings</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem 
          onClick={handleSignOut}
          disabled={isLoggingOut}
          className="text-red-500 focus:text-red-500"
        >
          {isLoggingOut ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              <span>Logging out...</span>
            </>
          ) : (
            <>
              <LogOut className="mr-2 h-4 w-4" />
              <span>Log out</span>
            </>
          )}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
