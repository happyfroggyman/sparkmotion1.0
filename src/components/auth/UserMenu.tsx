
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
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
  const { toast } = useToast();

  if (!user) return null;

  // Get user initials for avatar fallback
  const getInitials = () => {
    if (profile?.first_name && profile?.last_name) {
      return `${profile.first_name[0]}${profile.last_name[0]}`.toUpperCase();
    }
    return user.email?.substring(0, 2).toUpperCase() || 'U';
  };

  // Format display name
  const getDisplayName = () => {
    if (profile?.first_name && profile?.last_name) {
      return `${profile.first_name} ${profile.last_name}`;
    }
    return user.email || 'User';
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
      
      console.log('Logout completed, redirecting to admin auth page');
      toast({ 
        title: 'Logged out successfully',
        description: 'You have been logged out of your account'
      });
      setOpen(false);
      
      // Force navigation to auth page using window.location for a clean reload
      window.location.href = '/admin/auth';
    } catch (error: any) {
      console.error('Error during logout:', error);
      toast({ 
        title: 'Logout failed', 
        description: error.message || 'There was a problem logging you out. Please try again.',
        variant: 'destructive'
      });
      
      // If it's a timeout error, we should still navigate to auth page
      if (error.message?.includes('timed out')) {
        console.log('Logout timed out, forcing redirect to auth page');
        window.location.href = '/admin/auth';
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
          <AvatarImage src={profile?.avatar_url || undefined} />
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
        <DropdownMenuItem>
          <User className="mr-2 h-4 w-4" />
          <span>Profile</span>
        </DropdownMenuItem>
        <DropdownMenuItem>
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
