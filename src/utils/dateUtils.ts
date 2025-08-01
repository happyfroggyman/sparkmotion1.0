/**
 * Date utility functions for handling month calculations
 */

/**
 * Get the last day of a given month
 * @param year The year (e.g., 2025)
 * @param month The month (0-indexed, where 0 = January)
 * @returns The last day of the month (e.g., 28, 29, 30, or 31)
 */
export const getLastDayOfMonth = (year: number, month: number): number => {
  return new Date(year, month + 1, 0).getDate();
};

/**
 * Get the start and end date strings for a given month
 * @param year The year (e.g., 2025)
 * @param month The month (0-indexed, where 0 = January)
 * @returns Object with start and end date strings in YYYY-MM-DD format
 */
export const getMonthRange = (year: number, month: number): { start: string; end: string } => {
  const monthStr = String(month + 1).padStart(2, '0');
  const lastDay = getLastDayOfMonth(year, month);
  
  const start = `${year}-${monthStr}-01`;
  const end = `${year}-${monthStr}-${String(lastDay).padStart(2, '0')}`;
  
  return { start, end };
};

/**
 * Get the month range for a date string in YYYY-MM format
 * @param monthString The month string (e.g., "2025-08")
 * @returns Object with start and end date strings in YYYY-MM-DD format
 */
export const getMonthRangeFromString = (monthString: string): { start: string; end: string } => {
  const [yearStr, monthStr] = monthString.split('-');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10) - 1; // Convert to 0-indexed
  
  return getMonthRange(year, month);
};

/**
 * Format a date as YYYY-MM string
 * @param date The date to format
 * @returns The formatted date string (e.g., "2025-08")
 */
export const formatYearMonth = (date: Date): string => {
  return date.toISOString().slice(0, 7);
};