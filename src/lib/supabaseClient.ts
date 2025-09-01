import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';

const SUPABASE_URL = "https://iaxqiebomkbwebxhzqcb.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlheHFpZWJvbWtid2VieGh6cWNiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDI3Njg3MDQsImV4cCI6MjA1ODM0NDcwNH0.A1nVCBoveJVhRj1ZiBqQqrr-PfQcs9ZUXmQCfn1wTvA";

// Create a single instance of the Supabase client (singleton pattern)
let supabaseClient: ReturnType<typeof createClient<Database>> | null = null;

export const getSupabase = () => {
  if (!supabaseClient) {
    console.log('Creating new Supabase client instance');
    supabaseClient = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true
      }
    });
  }
  return supabaseClient;
};

// Export singleton instance as default export
export default getSupabase();