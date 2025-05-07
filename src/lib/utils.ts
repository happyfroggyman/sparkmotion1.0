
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
