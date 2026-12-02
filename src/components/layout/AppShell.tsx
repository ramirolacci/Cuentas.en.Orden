import { useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  ArrowLeftRight,
  BarChart3,
  CreditCard,
  Home,
  Landmark,
  LogOut,
  Menu,
  Moon,
  PieChart,
  Plus,
  Repeat,
  Sun,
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
import { useHousehold } from '@/hooks/useHouseholdData'
import { useThemeStore } from '@/stores/theme'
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
  const { txSheetOpen, editingTx, openNewTx, closeTxSheet } = useUiStore()
  const { theme, setTheme } = useThemeStore()
  const { user, isLocalMode, signOut } = useAuth()
  const { data: householdData } = useHousehold()
  const [profileOpen, setProfileOpen] = useState(false)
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
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border bg-surface md:flex lg:w-68">
        <div className="p-5 pb-3">
          <Logo />
          <button
            onClick={openNewTx}
            className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent font-bold text-accent-foreground shadow-accent transition hover:bg-accent-hover active:scale-[0.98]"
          >
            <Plus className="size-5" strokeWidth={2.5} /> Nuevo movimiento
          </button>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-2">
          {DESKTOP_SECTIONS.map((section) => (
            <div key={section.title}>
              <p className="mb-1.5 px-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80">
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
                        'flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition-colors',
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
        <div className="space-y-2.5 border-t border-border p-3">
          {/* Selector Claro / Oscuro */}
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-surface-muted p-1">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={cn(
                'flex h-8 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition',
                theme === 'light' ? 'bg-surface text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Sun className="size-3.5" /> Claro
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={cn(
                'flex h-8 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition',
                theme === 'dark' ? 'bg-surface text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Moon className="size-3.5" /> Oscuro
            </button>
          </div>

          {/* Bloque de usuario: avatar + nombre + botón cerrar sesión */}
          <div className="flex items-center gap-1.5 rounded-xl bg-background/60 p-1.5">
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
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
            <Link to="/privacidad" className="text-[11px] text-muted-foreground hover:text-brand hover:underline">
              Política de privacidad
            </Link>
          </div>
        </div>
      </aside>

      {/* Contenido */}
      <div className="flex min-w-0 flex-1 flex-col">
        <OfflineBanner />
        <main
          ref={mainRef}
          className="mx-auto w-full max-w-3xl flex-1 px-4 pb-32 pt-safe md:max-w-[1320px] md:px-8 md:pb-12 lg:px-10"
        >
          <Outlet />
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
      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} />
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
