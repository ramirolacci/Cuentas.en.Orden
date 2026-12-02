import { lazy, StrictMode, Suspense, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from '@/lib/auth'
import { AppGate } from '@/components/layout/AppGate'
import { AppShell } from '@/components/layout/AppShell'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { LoadingScreen } from '@/components/ui/LoadingScreen'
import { HomePage } from '@/pages/HomePage'
import { TransactionsPage } from '@/pages/TransactionsPage'
import { BudgetsPage } from '@/pages/BudgetsPage'
import { MorePage } from '@/pages/MorePage'
import { AccountsPage } from '@/pages/AccountsPage'
import { CategoriesPage } from '@/pages/CategoriesPage'
import { HouseholdPage } from '@/pages/HouseholdPage'
import { PrivacyPage } from '@/pages/PrivacyPage'
import { initTheme } from '@/stores/theme'
import { initNativeBridge } from '@/lib/native'
import './index.css'

const RecurringPage = lazy(() => import('@/pages/RecurringPage').then((m) => ({ default: m.RecurringPage })))
const CardsPage = lazy(() => import('@/pages/CardsPage').then((m) => ({ default: m.CardsPage })))
const GoalsPage = lazy(() => import('@/pages/GoalsPage').then((m) => ({ default: m.GoalsPage })))
const ReportsPage = lazy(() => import('@/pages/ReportsPage').then((m) => ({ default: m.ReportsPage })))

initTheme()
void initNativeBridge()

// Registrar Service Worker solo en producción (PWA instalable + caché offline)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
})

function withSuspense(node: ReactNode, message = 'Cargando…') {
  return <Suspense fallback={<LoadingScreen message={message} />}>{node}</Suspense>
}

const router = createBrowserRouter([
  { path: '/privacidad', element: <PrivacyPage /> },
  {
    element: (
      <AppGate>
        <AppShell />
      </AppGate>
    ),
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/movimientos', element: <TransactionsPage /> },
      { path: '/presupuestos', element: <BudgetsPage /> },
      { path: '/mas', element: <MorePage /> },
      { path: '/cuentas', element: <AccountsPage /> },
      { path: '/categorias', element: <CategoriesPage /> },
      { path: '/hogar', element: <HouseholdPage /> },
      { path: '/fijos', element: withSuspense(<RecurringPage />, 'Cargando gastos fijos…') },
      { path: '/tarjetas', element: withSuspense(<CardsPage />, 'Cargando tarjetas…') },
      { path: '/metas', element: withSuspense(<GoalsPage />, 'Cargando ahorro y dólares…') },
      { path: '/reportes', element: withSuspense(<ReportsPage />, 'Cargando reportes…') },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <RouterProvider router={router} />
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  </StrictMode>,
)
