/**
 * Detects if the app is running inside a Capacitor mobile app
 */
export const isMobileApp = (): boolean => {
  // Check for Capacitor global object
  if (typeof window !== 'undefined' && 'Capacitor' in window) {
    return true;
  }
  
  // Check for Capacitor in user agent (some versions add this)
  if (typeof navigator !== 'undefined' && navigator.userAgent.includes('Capacitor')) {
    return true;
  }
  
  // Check for capacitor protocol
  if (typeof window !== 'undefined' && window.location.protocol === 'capacitor:') {
    return true;
  }
  
  return false;
};
