import React from 'react';
import { useMessages } from '@/contexts/MessageContext';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';

export function GroupMessagingTest() {
  const { user } = useAuth();
  const { 
    groups, 
    isAdmin, 
    currentUser, 
    loading, 
    error,
    createGroup,
    availableUsers
  } = useMessages();

  const testCreateGroup = async () => {
    try {
      const allUsers = [...availableUsers.Staff, ...availableUsers.Parent, ...availableUsers.Admin];
      const memberIds = allUsers.slice(0, 2).map(u => u.id); // Take first 2 users
      
      await createGroup('Test Group', memberIds);
      console.log('Test group created successfully!');
    } catch (err) {
      console.error('Failed to create test group:', err);
    }
  };

  return (
    <div className="p-4 border rounded-lg bg-muted/50">
      <h3 className="font-semibold mb-2">Group Messaging Debug</h3>
      <div className="space-y-2 text-sm">
        <p><strong>User ID:</strong> {user?.id}</p>
        <p><strong>User Role:</strong> {user?.user_metadata?.role}</p>
        <p><strong>Gym ID:</strong> {user?.user_metadata?.gym_id}</p>
        <p><strong>Is Admin:</strong> {isAdmin ? 'Yes' : 'No'}</p>
        <p><strong>Current User:</strong> {currentUser?.name || 'Not loaded'}</p>
        <p><strong>Loading:</strong> {loading ? 'Yes' : 'No'}</p>
        <p><strong>Error:</strong> {error || 'None'}</p>
        <p><strong>Groups Count:</strong> {groups.length}</p>
        <p><strong>Available Users:</strong> {
          Object.values(availableUsers).reduce((total, users) => total + users.length, 0)
        }</p>
      </div>
      
      {groups.length > 0 && (
        <div className="mt-2">
          <p><strong>Groups:</strong></p>
          <ul className="text-xs ml-4">
            {groups.map(group => (
              <li key={group.id}>
                {group.name} ({group.members?.length || 0} members)
              </li>
            ))}
          </ul>
        </div>
      )}

      {isAdmin && (
        <Button 
          onClick={testCreateGroup} 
          size="sm" 
          className="mt-2"
          disabled={Object.values(availableUsers).every(users => users.length === 0)}
        >
          Create Test Group
        </Button>
      )}
    </div>
  );
}