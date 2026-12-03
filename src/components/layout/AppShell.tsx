import { useRef } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  ArrowLeftRight,
  BarChart3,
  CreditCard,
  Home,
  Landmark,
  LogOut,
  Menu,
  PieChart,
  Plus,
  Repeat,
  Tags,
  Target,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { NewTransactionSheet } from '@/features/transactions/NewTransactionSheet'
import { ProfileModal } from '@/features/profile/ProfileModal'
import { UserAvatar } from '@/components/UserAvatar'
import { OfflineBanner } from '@/components/pwa/PwaStatus'
import { Toaster } from '@/components/ui/Toaster'
import { useAuth } from '@/lib/auth'
import { usePageMotion } from '@/lib/motion'
import { APP_VERSION } from '@/lib/version'
import { useHousehold } from '@/hooks/useHouseholdData'
import { useUiStore } from '@/stores/ui'

/** Navegación inferior exclusiva de móvil (no se modifica). */
const MOBILE_NAV = [
  { to: '/', label: 'Inicio', icon: Home, end: true },
  { to: '/movimientos', label: 'Movimientos', icon: ArrowLeftRight },
  { to: '/presupuestos', label: 'Presupuestos', icon: PieChart },
  { to: '/mas', label: 'Más', icon: Menu },
] as const

interface DesktopNavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
}

const DESKTOP_SECTIONS: { title: string; items: DesktopNavItem[] }[] = [
  {
    title: 'General',
    items: [
      { to: '/', label: 'Inicio', icon: Home, end: true },
      { to: '/movimientos', label: 'Movimientos', icon: ArrowLeftRight },
      { to: '/presupuestos', label: 'Presupuestos', icon: PieChart },
      { to: '/reportes', label: 'Reportes', icon: BarChart3 },
    ],
  },
  {
    title: 'Planificación',
    items: [
      { to: '/fijos', label: 'Gastos fijos', icon: Repeat },
      { to: '/tarjetas', label: 'Tarjetas de crédito', icon: CreditCard },
      { to: '/metas', label: 'Ahorro y dólares', icon: Target },
    ],
  },
  {
    title: 'Configuración',
    items: [
      { to: '/cuentas', label: 'Cuentas', icon: Landmark },
      { to: '/categorias', label: 'Categorías', icon: Tags },
      { to: '/hogar', label: 'Hogar y pareja', icon: Users },
    ],
  },
]

export function AppShell() {
  const { txSheetOpen, editingTx, profileOpen, openNewTx, closeTxSheet, openProfile, closeProfile } = useUiStore()
  const { user, isLocalMode, signOut } = useAuth()
  const { data: householdData } = useHousehold()
  const location = useLocation()
  const mainRef = useRef<HTMLElement>(null)

  usePageMotion(mainRef, location.pathname)

  const currentMember = householdData?.members.find((m) => m.user_id === user?.id)
  const displayName = currentMember?.profile.display_name ?? user?.displayName ?? 'Usuario'
  const avatarColor = currentMember?.profile.avatar_color ?? '#1d5c63'
  const avatarUrl = currentMember?.profile.avatar_url ?? null

  return (
    <div className="min-h-dvh md:flex">
      {/* Barra lateral — escritorio */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-border bg-surface md:flex xl:w-68">
        <div className="p-4 pb-2 xl:p-5 xl:pb-3">
          <Logo />
          <button
            onClick={openNewTx}
            className="mt-3.5 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-accent text-sm font-bold text-accent-foreground shadow-accent transition hover:bg-accent-hover active:scale-[0.98] xl:mt-5 xl:h-11 xl:text-base"
          >
            <Plus className="size-4 xl:size-5" strokeWidth={2.5} /> Nuevo movimiento
          </button>
        </div>

        <nav className="flex-1 space-y-3 overflow-y-auto px-3 py-1.5 xl:space-y-5 xl:py-2">
          {DESKTOP_SECTIONS.map((section) => (
            <div key={section.title}>
              <p className="mb-1 px-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80 xl:mb-1.5">
                {section.title}
              </p>
              <div className="space-y-0.5">
                {section.items.map(({ to, label, icon: Icon, end }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2.5 rounded-xl px-3 py-1.5 text-sm font-semibold transition-colors xl:gap-3 xl:py-2',
                        isActive
                          ? 'bg-brand-soft text-brand'
                          : 'text-muted-foreground hover:bg-surface-muted/70 hover:text-foreground',
                      )
                    }
                  >
                    <Icon className="size-[18px]" /> {label}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* Pie del sidebar — escritorio */}
        <div className="space-y-2 border-t border-border p-3">
          {/* Bloque de usuario: avatar + nombre + botón cerrar sesión */}
          <div className="flex items-center gap-1.5 rounded-xl bg-background/60 p-1.5">
            <button
              type="button"
              onClick={openProfile}
              title="Configurar mi perfil"
              className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg p-1 text-left transition hover:bg-surface-muted/70"
            >
              <UserAvatar name={displayName} color={avatarColor} avatarUrl={avatarUrl} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold leading-tight text-foreground">{displayName}</p>
                <p className="truncate text-[11px] leading-tight text-muted-foreground">
                  {householdData?.household.name ?? 'Nuestro hogar'}
                </p>
              </div>
            </button>

            {!isLocalMode && (
              <button
                type="button"
                onClick={() => void signOut()}
                title="Cerrar sesión"
                aria-label="Cerrar sesión"
                className="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground transition hover:bg-surface-muted hover:text-expense"
              >
                <LogOut className="size-4" />
              </button>
            )}
          </div>

          <div className="flex justify-center">
            <Link to="/privacidad" className="text-[11px] text-muted-foreground transition hover:text-brand hover:underline">
              Política de privacidad
            </Link>
          </div>
        </div>
      </aside>

      {/* Contenido */}
      <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
        <OfflineBanner />
        <main
          ref={mainRef}
          className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 pb-28 pt-safe md:max-w-[1320px] md:px-6 md:pb-8 xl:px-10"
        >
          <div className="flex-1">
            <Outlet />
          </div>

          {/* Footer sutil unificado en todas las pantallas */}
          <footer className="mt-10 flex items-center justify-between gap-2 border-t border-border/70 pt-4 text-xs text-muted-foreground/80 md:justify-end">
            <Link to="/privacidad" className="transition hover:text-brand hover:underline md:hidden">
              Política de privacidad
            </Link>
            <span>Cuentas en Orden · v{APP_VERSION}</span>
          </footer>
        </main>
      </div>

      {/* Navegación inferior — móvil (sin cambios) */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/90 pb-safe backdrop-blur-lg md:hidden">
        <div className="relative mx-auto grid h-16 max-w-md grid-cols-5 items-center">
          {MOBILE_NAV.slice(0, 2).map((item) => (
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
          {MOBILE_NAV.slice(2).map((item) => (
            <BottomItem key={item.to} {...item} />
          ))}
        </div>
      </nav>

      <NewTransactionSheet open={txSheetOpen} editing={editingTx} onClose={closeTxSheet} />
      <ProfileModal open={profileOpen} onClose={closeProfile} />
      <Toaster />
    </div>
  )
}

function BottomItem({ to, label, icon: Icon, ...rest }: (typeof MOBILE_NAV)[number]) {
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
