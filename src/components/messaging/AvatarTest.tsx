import React from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';

// Test component to verify avatar URL construction
export const AvatarTest = () => {
  const testAvatarPath = "6201a1bd-534a-4f3e-884a-f6aed986ae10/1755471787870.jpg";
  
  const getAvatarUrl = (avatar_path: string) => {
    try {
      const { data } = supabase.storage
        .from('avatars')
        .getPublicUrl(avatar_path);
      
      console.log('Test avatar URL:', data.publicUrl);
      return data.publicUrl;
    } catch (error) {
      console.error('Error constructing test avatar URL:', error);
      return undefined;
    }
  };

  const avatarUrl = getAvatarUrl(testAvatarPath);

  return (
    <div className="p-4 border rounded">
      <h3 className="text-lg font-semibold mb-4">Avatar URL Test</h3>
      <div className="space-y-2">
        <p><strong>Raw path:</strong> {testAvatarPath}</p>
        <p><strong>Generated URL:</strong> {avatarUrl}</p>
        <div className="flex items-center gap-4">
          <Avatar className="h-16 w-16">
            <AvatarImage 
              src={avatarUrl} 
              alt="Test Avatar"
              onError={(e) => {
                console.error('Test avatar failed to load:', e.currentTarget.src);
              }}
              onLoad={() => {
                console.log('Test avatar loaded successfully:', avatarUrl);
              }}
            />
            <AvatarFallback>TA</AvatarFallback>
          </Avatar>
          <div>
            <p className="text-sm text-muted-foreground">
              Avatar should display above. Check console for loading status.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};