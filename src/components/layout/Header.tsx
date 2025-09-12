
// ZNE - 08/30/2025
import { UserMenu } from '@/components/auth/UserMenu';
import { MessageMenu } from '@/components/messaging/MessageMenu';
import { useAuth } from '@/contexts/AuthContext';
import { useEffect, useState } from 'react';
import { getSupabase } from '@/lib/supabaseClient';

/* ZNE-HEADER-COMPONENT */

interface HeaderProps {
  sidebarExpanded?: boolean;
}

export function Header({ sidebarExpanded }: HeaderProps) {
  const { user, profile, gymData, loading: authLoading } = useAuth();
  const [gymName, setGymName] = useState<string>('Loading gym...');
  
  const supabaseClient = getSupabase();

  // Enhanced gym name fetching with metadata priority
  useEffect(() => {
    const fetchGymName = async () => {
      if (!profile?.gym_id) {
        console.warn('Header: No gym_id found in profile, using default');
        setGymName('Gym Name Unavailable');
        return;
      }

      // Priority 1: Use gym_name from user metadata
      const metadataGymName = user?.user_metadata?.gym_name;
      if (metadataGymName && metadataGymName !== 'Unknown Gym') {
        console.log('Header: Using gym_name from metadata:', metadataGymName);
        setGymName(metadataGymName);
        return;
      }

      // Priority 2: Use existing gymData if available and not "Unknown Gym"
      if (gymData?.name && gymData.name !== 'Unknown Gym') {
        console.log('Header: Using gym_name from gymData:', gymData.name);
        setGymName(gymData.name);
        return;
      }

      // Priority 3: Call edge function to bypass RLS restrictions
      console.log('Header: Calling edge function to fetch gym data for gym_id:', profile.gym_id);
      try {
        const { data, error } = await supabaseClient.functions.invoke('get-gym-info', {
          body: { gym_id: profile.gym_id }
        });

        if (error) {
          console.error('Header: Edge function error:', error);
          setGymName('SparkMotion Gym');
          return;
        }

        if (data?.gym_name) {
          console.log('Header: Gym data fetched via edge function:', data.gym_name);
          setGymName(data.gym_name);
          return;
        }

        // Fallback: Direct database fetch with enhanced logging
        console.log('Header: Fallback to direct database fetch for gym_id:', profile.gym_id);
        const { data: gymData, error: dbError } = await supabaseClient
          .from('gyms')
          .select('name, id')
          .eq('id', profile.gym_id)
          .single();

        if (dbError) {
          console.error('Header: Database error:', dbError.message, dbError.details, dbError.code);
          setGymName('SparkMotion Gym'); // Generic fallback name
        } else if (gymData?.name) {
          console.log('Header: Gym data fetched successfully:', gymData);
          setGymName(gymData.name);
        } else {
          console.warn('Header: No gym name returned, using fallback');
          setGymName('SparkMotion Gym');
        }
      } catch (error) {
        console.error('Header: Exception during gym fetch:', error);
        setGymName('SparkMotion Gym'); // Generic fallback
      }
    };

    if (!authLoading && profile?.gym_id) {
      fetchGymName();
    }
  }, [profile?.gym_id, user?.user_metadata?.gym_name, gymData?.name, authLoading, supabaseClient]);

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
    </header>
  );
}
