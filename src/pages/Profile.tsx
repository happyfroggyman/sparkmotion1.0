
import React from 'react';
import { useAuth } from '@/contexts/AuthContext';

export default function Profile() {
  const { profile } = useAuth();

  return (
    <div className="space-y-6 max-w-xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">User Profile</h1>
      {profile ? (
        <div>
          <p>Name: {profile.first_name} {profile.last_name}</p>
          <p>Email: {profile.email}</p>
          {/* Add more profile details as needed */}
        </div>
      ) : (
        <p>Loading profile...</p>
      )}
    </div>
  );
}
