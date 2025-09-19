/**
 * Avatar utilities for handling profile pictures with robust fallback strategy
 */
import { supabase } from '@/lib/supabaseClient';

/**
 * Generates a fallback avatar URL using UI Avatars service
 * @param name - User's name for generating avatar
 * @param size - Avatar size (default: 128)
 * @param backgroundColor - Background color without # (default: 6366f1)
 * @param textColor - Text color without # (default: ffffff)
 * @returns Generated avatar URL
 */
export const generateFallbackAvatarUrl = (
  name: string = 'User',
  size: number = 128,
  backgroundColor: string = '6366f1',
  textColor: string = 'ffffff'
): string => {
  const encodedName = encodeURIComponent(name.trim() || 'U');
  return `https://ui-avatars.com/api/?name=${encodedName}&background=${backgroundColor}&color=${textColor}&size=${size}&rounded=true`;
};

/**
 * Gets avatar URL with fallback strategy
 * Uses uploaded avatar from Supabase storage if available, otherwise falls back to UI Avatars
 * @param avatarUrl - Original avatar URL (can be null/undefined)
 * @param userName - User's name for fallback generation
 * @param size - Avatar size (default: 128)
 * @param cacheBuster - Optional timestamp to bust browser cache
 * @returns Avatar URL (always returns a valid URL)
 */
export const getAvatarUrlWithFallback = (
  avatarUrl?: string | null,
  userName?: string,
  size: number = 128,
  cacheBuster?: number
): string => {
  if (avatarUrl) {
    try {
      // 1) If it's already an absolute URL, use it as-is
      if (/^https?:\/\//i.test(avatarUrl)) {
        let url = avatarUrl;
        if (cacheBuster) {
          const separator = url.includes('?') ? '&' : '?';
          url = `${url}${separator}cb=${cacheBuster}`;
        }
        return url;
      }

      // 2) Otherwise, treat it as a storage path and pick the correct bucket
      let bucket = 'avatars';
      let path = avatarUrl;

      if (avatarUrl.startsWith('student-avatars/')) {
        bucket = 'student-avatars';
        path = avatarUrl.replace(/^student-avatars\//, '');
      } else if (avatarUrl.startsWith('avatars/')) {
        bucket = 'avatars';
        path = avatarUrl.replace(/^avatars\//, '');
      } else if (avatarUrl.startsWith('profile-photos/')) {
        bucket = 'profile-photos';
        path = avatarUrl.replace(/^profile-photos\//, '');
      } else {
        // For bare paths, try profile-photos first (for staff/admin), then avatars
        const buckets = ['profile-photos', 'avatars'];
        for (const testBucket of buckets) {
          try {
            const { data } = supabase.storage.from(testBucket).getPublicUrl(avatarUrl);
            if (data.publicUrl) {
              let url = data.publicUrl;
              if (cacheBuster) {
                const separator = url.includes('?') ? '&' : '?';
                url = `${url}${separator}cb=${cacheBuster}`;
              }
              return url;
            }
          } catch (bucketError) {
            // Continue to next bucket
            continue;
          }
        }
        // If no bucket worked, default to avatars
        bucket = 'avatars';
        path = avatarUrl;
      }

      const { data } = supabase.storage.from(bucket).getPublicUrl(path);
      let url = data.publicUrl;
      if (cacheBuster) {
        const separator = url.includes('?') ? '&' : '?';
        url = `${url}${separator}cb=${cacheBuster}`;
      }
      return url;
    } catch (error) {
      console.warn('Failed to build avatar URL:', error);
    }
  }
  // 3) Fallback to UI Avatars when no uploaded avatar or on error
  return generateFallbackAvatarUrl(userName || 'User', size);
};

/**
 * Generates initials from a name for AvatarFallback components
 * @param firstName - First name
 * @param lastName - Last name (optional)
 * @returns Initials (1-2 characters)
 */
export const getInitials = (firstName?: string, lastName?: string): string => {
  if (!firstName && !lastName) return 'U';
  
  const first = (firstName || '').trim().charAt(0).toUpperCase();
  const last = (lastName || '').trim().charAt(0).toUpperCase();
  
  if (first && last) return `${first}${last}`;
  if (first) return first;
  if (last) return last;
  return 'U';
};

/**
 * Generates initials from full name
 * @param fullName - Full name string
 * @returns Initials (1-2 characters)
 */
export const getInitialsFromFullName = (fullName?: string): string => {
  if (!fullName) return 'U';
  
  const names = fullName.trim().split(' ').filter(Boolean);
  if (names.length === 0) return 'U';
  if (names.length === 1) return names[0].charAt(0).toUpperCase();
  
  const first = names[0].charAt(0).toUpperCase();
  const last = names[names.length - 1].charAt(0).toUpperCase();
  return `${first}${last}`;
};

/**
 * Enhanced error handler for Avatar components
 * @param e - Error event from AvatarImage
 * @param userName - User name for logging
 */
export const handleAvatarError = (e: React.SyntheticEvent<HTMLImageElement>, userName: string = 'User') => {
  const imgElement = e.currentTarget;
  
  // Prevent infinite loops
  if (imgElement.getAttribute('data-error') === 'true') {
    return;
  }
  
  imgElement.setAttribute('data-error', 'true');
  // Will rely on AvatarFallback component - no excessive logging needed
};