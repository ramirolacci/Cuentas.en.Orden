import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from '@/lib/auth'
import { AppGate } from '@/components/layout/AppGate'
import { AppShell } from '@/components/layout/AppShell'
import { HomePage } from '@/pages/HomePage'
import { TransactionsPage } from '@/pages/TransactionsPage'
import { BudgetsPage } from '@/pages/BudgetsPage'
import { MorePage } from '@/pages/MorePage'
import { AccountsPage } from '@/pages/AccountsPage'
import { CategoriesPage } from '@/pages/CategoriesPage'
import { HouseholdPage } from '@/pages/HouseholdPage'
import { RecurringPage } from '@/pages/RecurringPage'
import { CardsPage } from '@/pages/CardsPage'
import { GoalsPage } from '@/pages/GoalsPage'
import { initTheme } from '@/stores/theme'
import './index.css'

const ReportsPage = lazy(() => import('@/pages/ReportsPage').then((m) => ({ default: m.ReportsPage })))

initTheme()

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
})

const router = createBrowserRouter([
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
      { path: '/fijos', element: <RecurringPage /> },
      { path: '/tarjetas', element: <CardsPage /> },
      { path: '/metas', element: <GoalsPage /> },
      {
        path: '/reportes',
        element: (
          <Suspense fallback={<p className="py-12 text-center text-sm text-muted-foreground">Cargando reportes…</p>}>
            <ReportsPage />
          </Suspense>
        ),
      },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
)
