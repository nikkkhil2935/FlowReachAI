import { createClient } from '@supabase/supabase-js';
import { publicSupabaseConfig } from './lib/publicSupabaseConfig.js';

const { url, key } = publicSupabaseConfig(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY);
export const supabase = createClient(url, key);
