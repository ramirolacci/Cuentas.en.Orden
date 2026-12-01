import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** true cuando .env.local tiene las credenciales de Supabase. */
export const isSupabaseConfigured = Boolean(url && anonKey && !url.includes('xxxxxxxx'))

/**
 * Cliente de Supabase. Es null hasta configurar las variables de entorno
 * (ver .env.example). La Fase 1 lo vuelve obligatorio.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url!, anonKey!, {
      auth: { persistSession: true, autoRefreshToken: true },
    })
  : null
