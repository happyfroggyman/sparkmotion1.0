import React from 'react';
import { Button } from '@/components/ui/button';
import { useMessages } from '@/contexts/MessageContext';
import { useAuth } from '@/contexts/AuthContext';

export function MessagingDebugButton() {
  const { user } = useAuth();
  const { 
    groups, 
    isAdmin, 
    currentUser, 
    loading, 
    error,
    availableUsers
  } = useMessages();

  const logDebugInfo = () => {
    console.clear();
    console.log('=== MESSAGING DEBUG INFO ===');
    console.log('Auth User:', user);
    console.log('User ID:', user?.id);
    console.log('User metadata:', user?.user_metadata);
    console.log('Gym ID:', user?.user_metadata?.gym_id);
    console.log('Current User from DB:', currentUser);
    console.log('Is Admin:', isAdmin);
    console.log('Loading:', loading);
    console.log('Error:', error);
    console.log('Groups Count:', groups.length);
    console.log('Groups:', groups);
    console.log('Available Users:', availableUsers);
    console.log('Total Available Users:', 
      Object.values(availableUsers).reduce((total, users) => total + users.length, 0)
    );
    console.log('=== END DEBUG INFO ===');
  };

  return (
    <Button 
      onClick={logDebugInfo} 
      variant="outline" 
      size="sm"
      className="fixed top-20 right-4 z-50 bg-red-500 text-white hover:bg-red-600"
    >
      Debug Messaging
    </Button>
  );
}