/**
 * Avatar utilities for handling profile pictures with robust fallback strategy
 * Addresses CORS blocking issues with Supabase storage URLs
 */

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
 * Gets avatar URL with fallback strategy to avoid CORS issues
 * Always returns UI Avatars to prevent browser blocking of Supabase URLs
 * @param avatarUrl - Original avatar URL (can be null/undefined)
 * @param userName - User's name for fallback generation
 * @param size - Avatar size (default: 128)
 * @returns Avatar URL (always returns a valid URL)
 */
export const getAvatarUrlWithFallback = (
  avatarUrl?: string | null,
  userName?: string,
  size: number = 128
): string => {
  // Always use UI Avatars as primary strategy to avoid CORS blocking
  const fallbackUrl = generateFallbackAvatarUrl(userName || 'User', size);
  
  if (!avatarUrl) {
    console.log('[AvatarUtils] No avatar_url provided, using UI Avatars:', fallbackUrl);
    return fallbackUrl;
  }
  
  // Even if we have a Supabase URL, use UI Avatars to prevent CORS issues
  if (!avatarUrl.startsWith('http')) {
    console.log('[AvatarUtils] Supabase path detected, using UI Avatars instead to avoid CORS:', avatarUrl);
    return fallbackUrl;
  }
  
  // For external URLs, we could try them, but UI Avatars is more reliable
  console.log('[AvatarUtils] External URL detected, using UI Avatars for consistency:', avatarUrl);
  return fallbackUrl;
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
  const originalSrc = imgElement.src;
  
  console.log(`[AvatarUtils] Avatar failed to load for ${userName}:`, originalSrc);
  
  // Prevent infinite loops
  if (imgElement.getAttribute('data-error') === 'true') {
    console.log(`[AvatarUtils] Error already handled for ${userName}, will show fallback component`);
    return;
  }
  
  imgElement.setAttribute('data-error', 'true');
  console.log(`[AvatarUtils] Will rely on AvatarFallback component for ${userName}`);
};