import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { isSupabaseConfigured, supabase } from './supabase'

export interface AuthUser {
  id: string
  email: string
  displayName: string
}

interface AuthContextValue {
  user: AuthUser | null
  loading: boolean
  isLocalMode: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, displayName: string) => Promise<{ needsConfirmation: boolean }>
  signOut: () => Promise<void>
}

export const LOCAL_USER: AuthUser = {
  id: 'local-user-1',
  email: 'local@cuentasenorden.app',
  displayName: 'Vos',
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(isSupabaseConfigured ? null : LOCAL_USER)
  const [loading, setLoading] = useState(isSupabaseConfigured)

  useEffect(() => {
    if (!supabase) return

    let mounted = true
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return
      const sUser = data.session?.user
      setUser(
        sUser
          ? {
              id: sUser.id,
              email: sUser.email ?? '',
              displayName:
                (sUser.user_metadata?.display_name as string | undefined) ||
                sUser.email?.split('@')[0] ||
                'Usuario',
            }
          : null,
      )
      setLoading(false)
    })

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const sUser = session?.user
      setUser(
        sUser
          ? {
              id: sUser.id,
              email: sUser.email ?? '',
              displayName:
                (sUser.user_metadata?.display_name as string | undefined) ||
                sUser.email?.split('@')[0] ||
                'Usuario',
            }
          : null,
      )
      setLoading(false)
    })

    return () => {
      mounted = false
      sub.subscription.unsubscribe()
    }
  }, [])

  const signIn = async (email: string, password: string) => {
    if (!supabase) {
      setUser(LOCAL_USER)
      return
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw new Error(translateAuthError(error.message))
  }

  const signUp = async (email: string, password: string, displayName: string) => {
    if (!supabase) {
      setUser(LOCAL_USER)
      return { needsConfirmation: false }
    }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName.trim() } },
    })
    if (error) throw new Error(translateAuthError(error.message))
    return { needsConfirmation: !data.session }
  }

  const signOut = async () => {
    if (!supabase) return
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isLocalMode: !isSupabaseConfigured,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return ctx
}

function translateAuthError(message: string): string {
  const m = message.toLowerCase()
  if (m.includes('invalid login credentials')) return 'Email o contraseña incorrectos.'
  if (m.includes('user already registered')) return 'Ya existe una cuenta con ese email.'
  if (m.includes('password should be at least')) return 'La contraseña debe tener al menos 6 caracteres.'
  if (m.includes('email not confirmed')) return 'Revisá tu correo para confirmar tu cuenta antes de ingresar.'
  return message
}
