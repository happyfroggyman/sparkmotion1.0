// Generic timeout and cache helpers for Supabase queries

export const withTimeout = async <T = any>(queryOrPromise: any, timeoutMs: number = 3000): Promise<T> => {
  const timeoutPromise = new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error('Query timeout')), timeoutMs);
  });
  
  // Ensure we always have a real Promise (handles Supabase thenables)
  const promise: Promise<T> = Promise.resolve(queryOrPromise) as Promise<T>;
  
  return Promise.race([promise, timeoutPromise]) as Promise<T>;
};

export const getCache = (key: string): any => {
  try {
    const cached = localStorage.getItem(`cache_${key}`);
    if (!cached) return null;
    
    const { data, timestamp } = JSON.parse(cached);
    const now = Date.now();
    const maxAge = 5 * 60 * 1000; // 5 minutes
    
    if (now - timestamp > maxAge) {
      localStorage.removeItem(`cache_${key}`);
      return null;
    }
    
    return data;
  } catch {
    return null;
  }
};

export const setCache = (key: string, data: any): void => {
  try {
    const cacheData = {
      data,
      timestamp: Date.now()
    };
    localStorage.setItem(`cache_${key}`, JSON.stringify(cacheData));
  } catch {
    // Silently fail if localStorage is unavailable
  }
};