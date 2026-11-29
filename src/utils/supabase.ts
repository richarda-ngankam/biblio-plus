import { createClient } from '@supabase/supabase-js'

const supabaseEnv = (import.meta as ImportMeta & {
    env: {
        VITE_SUPABASE_URL?: string
        VITE_SUPABASE_PUBLISHABLE_KEY?: string
        VITE_SUPABASE_ANON_KEY?: string
    }
}).env

const supabaseUrl = supabaseEnv.VITE_SUPABASE_URL?.trim()
const supabaseKey = supabaseEnv.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
    || supabaseEnv.VITE_SUPABASE_ANON_KEY?.trim()

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey)
export const supabase = isSupabaseConfigured && supabaseUrl && supabaseKey
    ? createClient(supabaseUrl, supabaseKey)
    : null