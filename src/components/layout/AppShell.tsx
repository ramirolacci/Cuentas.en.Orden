import { NavLink, Outlet } from 'react-router-dom'
import { ArrowLeftRight, Home, Menu, PieChart, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { NewTransactionSheet } from '@/features/transactions/NewTransactionSheet'
import { OfflineBanner } from '@/components/pwa/PwaStatus'
import { Toaster } from '@/components/ui/Toaster'
import { useUiStore } from '@/stores/ui'

const NAV = [
  { to: '/', label: 'Inicio', icon: Home, end: true },
  { to: '/movimientos', label: 'Movimientos', icon: ArrowLeftRight },
  { to: '/presupuestos', label: 'Presupuestos', icon: PieChart },
  { to: '/mas', label: 'Más', icon: Menu },
] as const

export function AppShell() {
  const { txSheetOpen, editingTx, openNewTx, closeTxSheet } = useUiStore()

  return (
    <div className="min-h-dvh md:flex">
      {/* Barra lateral — escritorio */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border bg-surface p-4 md:flex">
        <Logo />
        <button
          onClick={openNewTx}
          className="mt-6 flex h-12 items-center justify-center gap-2 rounded-xl bg-accent font-bold text-accent-foreground shadow-accent transition hover:bg-accent-hover active:scale-[0.98]"
        >
          <Plus className="size-5" strokeWidth={2.5} /> Nuevo movimiento
        </button>
        <nav className="mt-6 space-y-1">
          {NAV.map(({ to, label, icon: Icon, ...rest }) => (
            <NavLink
              key={to}
              to={to}
              end={'end' in rest}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition-colors',
                  isActive ? 'bg-brand-soft text-brand' : 'text-muted-foreground hover:bg-surface-muted hover:text-foreground',
                )
              }
            >
              <Icon className="size-5" /> {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      {/* Contenido */}
      <div className="flex flex-1 flex-col">
        <OfflineBanner />
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-32 pt-safe md:px-8 md:pb-10">
          <Outlet />
        </main>
      </div>

      {/* Navegación inferior — móvil */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/90 pb-safe backdrop-blur-lg md:hidden">
        <div className="relative mx-auto grid h-16 max-w-md grid-cols-5 items-center">
          {NAV.slice(0, 2).map((item) => (
            <BottomItem key={item.to} {...item} />
          ))}
          <div className="flex justify-center">
            <button
              onClick={openNewTx}
              aria-label="Nuevo movimiento"
              className="-mt-8 grid size-15 place-items-center rounded-full bg-accent text-accent-foreground shadow-accent ring-4 ring-background transition hover:bg-accent-hover active:scale-90"
            >
              <Plus className="size-7" strokeWidth={2.75} />
            </button>
          </div>
          {NAV.slice(2).map((item) => (
            <BottomItem key={item.to} {...item} />
          ))}
        </div>
      </nav>

      <NewTransactionSheet open={txSheetOpen} editing={editingTx} onClose={closeTxSheet} />
      <Toaster />
    </div>
  )
}

function BottomItem({ to, label, icon: Icon, ...rest }: (typeof NAV)[number]) {
  return (
    <NavLink
      to={to}
      end={'end' in rest}
      className={({ isActive }) =>
        cn(
          'flex flex-col items-center gap-1 text-[11px] font-semibold transition-colors',
          isActive ? 'text-brand' : 'text-muted-foreground',
        )
      }
    >
      <Icon className="size-[22px]" />
      {label}
    </NavLink>
  )
}

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <img src="/favicon.svg" alt="" className="size-9" />
      <span className="text-lg font-extrabold tracking-tight">
        Cuentas <span className="text-brand">en Orden</span>
      </span>
    </div>
  )
}
