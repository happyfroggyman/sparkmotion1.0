
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    proxy: {
      // Proxy requests to Supabase functions to avoid CORS issues in development
      '/api/functions': {
        target: 'https://iaxqiebomkbwebxhzqcb.supabase.co/functions/v1',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/functions/, ''),
      }
    }
  },
  plugins: [
    react({
      // Disable React Strict Mode to prevent double-mounting components
      // This helps prevent multiple Supabase client instances
      strictMode: false
    }),
    mode === 'development' &&
    componentTagger(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
