
/**
 * Format a date string to a more readable format
 */
export const formatDate = (dateString: string) => {
  if (!dateString) return 'N/A';
  
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return 'Invalid date';
  
  return date.toLocaleDateString('en-US', { 
    month: 'long', 
    day: 'numeric', 
    year: 'numeric' 
  });
};

/**
 * Format a time string (HH:MM:SS) to 12-hour format with AM/PM
 */
export const formatTime = (timeString: string) => {
  if (!timeString) return 'N/A';
  
  // Parse the time string (HH:MM:SS)
  const [hours, minutes] = timeString.split(':');
  const hour = parseInt(hours, 10);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12; // Convert 0 to 12 for 12 AM
  
  return `${hour12}:${minutes} ${ampm}`;
};
