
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

/**
 * Formats a phone number to a standardized format
 */
export const formatPhoneNumber = (phone: string): string => {
  // Remove all non-digit characters
  const cleaned = phone.replace(/\D/g, '');
  
  // Check if the phone number has the correct length
  if (cleaned.length !== 10) {
    return phone; // Return original if not valid
  }
  
  // Format as (XXX) XXX-XXXX
  return `(${cleaned.substring(0, 3)}) ${cleaned.substring(3, 6)}-${cleaned.substring(6, 10)}`;
};

/**
 * Formats wage as currency with /hr suffix
 */
export const formatWage = (rate: number): string => {
  return formatCurrency(rate) + '/hr';
};

/**
 * Debugging utility to check RLS policies
 */
export const checkRLSPolicy = async (supabaseClient: any, tableName: string): Promise<void> => {
  try {
    console.log(`Checking RLS policy for ${tableName}...`);
    
    // First try to fetch without filters
    const { data, error } = await supabaseClient
      .from(tableName)
      .select('*')
      .limit(5);
    
    if (error) {
      console.error(`Error fetching from ${tableName}:`, error);
    } else {
      console.log(`Successful fetch from ${tableName}, got ${data.length} rows:`, data);
    }
  } catch (err) {
    console.error(`Exception checking RLS policy for ${tableName}:`, err);
  }
};
