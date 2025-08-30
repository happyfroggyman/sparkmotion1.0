
// ZNE - 08/30/2025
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

/**
 * Format time from 24-hour to 12-hour format
 * @param time - Time string in 24-hour format (HH:MM:SS)
 * @returns Time string in 12-hour format (HH:MM AM/PM)
 */
export function formatTimeTo12Hour(time?: string): string {
  if (!time) return 'N/A';
  
  // Extract hours and minutes
  const [hours, minutes] = time.split(':').map(Number);
  
  // Determine AM/PM
  const period = hours >= 12 ? 'PM' : 'AM';
  
  // Convert hours to 12-hour format
  const hours12 = hours % 12 || 12;
  
  // Format the time as HH:MM AM/PM
  return `${hours12}:${minutes.toString().padStart(2, '0')} ${period}`;
}

/**
 * Format date with day of week
 * @param dateString - Date string in ISO format (YYYY-MM-DD)
 * @param useUtc - Whether to use UTC for determining the day (used for events)
 * @param overrideDay - Optional specific day of week to display (used for classes that have a day_of_week field)
 * @returns Formatted date with day of week (e.g., "Mon, 2023-05-08")
 */
export function formatDateWithDayOfWeek(dateString?: string, useUtc: boolean = true, overrideDay?: string): string {
  if (!dateString) return 'N/A';
  
  // If a specific day of week is provided, use that
  if (overrideDay) {
    // Take first 3 characters of the day name
    const shortDay = overrideDay.substring(0, 3);
    return `${shortDay}, ${dateString}`;
  }
  
  // Create a date object
  const date = new Date(`${dateString}${useUtc ? 'T00:00:00Z' : ''}`);
  
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dayOfWeek = useUtc ? dayNames[date.getUTCDay()] : dayNames[date.getDay()];
  
  return `${dayOfWeek}, ${dateString}`;
}
