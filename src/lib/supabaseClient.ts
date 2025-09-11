import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';

// Singleton Supabase client to prevent multiple GoTrueClient instances
let supabaseClient: SupabaseClient<Database> | null = null;

const SUPABASE_URL = "https://iaxqiebomkbwebxhzqcb.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlheHFpZWJvbWtid2VieGh6cWNiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDI3Njg3MDQsImV4cCI6MjA1ODM0NDcwNH0.A1nVCBoveJVhRj1ZiBqQqrr-PfQcs9ZUXmQCfn1wTvA";

export const getSupabase = (): SupabaseClient<Database> => {
  if (!supabaseClient) {
    console.log('Creating singleton Supabase client');
    supabaseClient = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
        storage: typeof window !== 'undefined' ? window.localStorage : undefined,
        storageKey: 'supabase.auth.token'
      }
    });
  }
  return supabaseClient;
};

// Export the singleton instance
export const supabase = getSupabase();

// For backward compatibility
export const getSupabaseClient = () => supabase;