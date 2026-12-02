import type { ReactNode } from 'react'
import { useAuth } from '@/lib/auth'
import { useHousehold, useHouseholdRealtime } from '@/hooks/useHouseholdData'
import { AuthPage } from '@/pages/AuthPage'
import { OnboardingPage } from '@/pages/OnboardingPage'
import { LoadingScreen } from '@/components/ui/LoadingScreen'

/**
 * Controla acceso:
 * 1. Si no hay sesión (en modo Supabase) → AuthPage
 * 2. Si no tiene hogar → OnboardingPage
 * 3. Si tiene hogar → activa sincronización Realtime y renderiza la app
 */
export function AppGate({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const householdQuery = useHousehold()

  useHouseholdRealtime(householdQuery.data?.household.id)

  if (loading || (user && householdQuery.isLoading)) {
    return <LoadingScreen message="Cargando tus cuentas…" fullScreen />
  }

  if (!user) return <AuthPage />
  if (!householdQuery.data) return <OnboardingPage />

  return <>{children}</>
}
