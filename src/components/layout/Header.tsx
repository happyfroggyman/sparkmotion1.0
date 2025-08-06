
import { UserMenu } from '@/components/auth/UserMenu';
import { MessageMenu } from '@/components/messaging/MessageMenu';
import { MessagingDebugButton } from '@/components/messaging/MessagingDebugButton';
import { useAuth } from '@/contexts/AuthContext';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface HeaderProps {
  sidebarExpanded?: boolean;
}

export function Header({ sidebarExpanded }: HeaderProps) {
  const { user } = useAuth();
  const [gymName, setGymName] = useState<string | null>(null);

  useEffect(() => {
    const fetchGymName = async () => {
      if (!user?.user_metadata?.gym_id) return;

      try {
        const { data, error } = await supabase
          .from('gyms')
          .select('name')
          .eq('id', user.user_metadata.gym_id)
          .single();

        if (error) throw error;
        setGymName(data.name);
      } catch (err) {
        console.error('Error fetching gym name:', err);
      }
    };

    fetchGymName();
  }, [user?.user_metadata?.gym_id]);

  return (
    <header className="flex items-center justify-between h-16 px-6 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex items-center">
        {gymName && (
          <h2 className="text-lg font-semibold text-primary">{gymName}</h2>
        )}
      </div>
      <div className="flex items-center space-x-2">
        <MessageMenu />
        <UserMenu />
      </div>
      <MessagingDebugButton />
    </header>
  );
}
