import { createClient, SupabaseClient } from '@supabase/supabase-js';

let supabaseInstance: SupabaseClient | null = null;

export const getSupabase = (): SupabaseClient => {
  if (!supabaseInstance) {
    const supabaseUrl = 'https://iaxqiebomkbwebxhzqcb.supabase.co';
    const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlheHFpZWJvbWtid2VieGh6cWNiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDI3Njg3MDQsImV4cCI6MjA1ODM0NDcwNH0.A1nVCBoveJVhRj1ZiBqQqrr-PfQcs9ZUXmQCfn1wTvA';
    
    supabaseInstance = createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
    
    console.log('Supabase client initialized as singleton');
  }
  
  return supabaseInstance;
};

// Export default client for backward compatibility
export const supabase = getSupabase();