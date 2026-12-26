import { createClient } from '@supabase/supabase-js';
import { lerAuthConfig } from './auth-config';
export const authConfig=lerAuthConfig({url:import.meta.env.VITE_SUPABASE_URL,key:import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,google:import.meta.env.VITE_GOOGLE_AUTH_ENABLED});
export const authClient=authConfig ? createClient(authConfig.url,authConfig.key,{auth:{flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storageKey:'nutriuti.auth.v1'}}) : null;
