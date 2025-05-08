
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Generate initials from first and last names
 * @param firstName - First name
 * @param lastName - Last name
 * @returns String of up to two characters representing the initials
 */
export function getInitials(firstName?: string | null, lastName?: string | null): string {
  const firstInitial = firstName ? firstName.charAt(0).toUpperCase() : '';
  const lastInitial = lastName ? lastName.charAt(0).toUpperCase() : '';
  return `${firstInitial}${lastInitial}`.substring(0, 2);
}

/**
 * Get full name by combining first and last name
 * @param firstName - First name
 * @param lastName - Last name
 * @returns Full name as a string
 */
export function getFullName(firstName?: string | null, lastName?: string | null): string {
  return [firstName, lastName].filter(Boolean).join(' ') || 'Unknown';
}

/**
 * Format event type from snake_case to Title Case
 * @param eventType - Event type in snake_case format
 * @returns Formatted event type in Title Case
 */
export function formatEventType(eventType?: string | null): string {
  if (!eventType) return 'Unknown';
  
  // Replace underscores with spaces and capitalize each word
  return eventType
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}
