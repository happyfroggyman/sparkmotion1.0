
// Utility functions for the StaffList component

/**
 * Formats currency values to a localized string with 2 decimal places
 */
export const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2
  }).format(value);
};

/**
 * Calculates the expected weekly earnings based on hourly rate and weekly hours
 */
export const calculateWeeklyEarnings = (hourlyRate: number, weeklyHours: number): number => {
  return hourlyRate * weeklyHours;
};
