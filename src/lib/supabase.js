import { createClient } from '@supabase/supabase-js'
import { SUPABASE_KEY, SUPABASE_URL } from './supabaseConfig.js'

// Handles logins, and the admin's data. Large, so load it only when someone signs in or opens /admin.
export const db = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { flowType: 'pkce', detectSessionInUrl: false } })
