import { Link } from 'react-router-dom'
import {
  BarChart3,
  ChevronRight,
  Cloud,
  CloudOff,
  CreditCard,
  Landmark,
  LogOut,
  Repeat,
  Tags,
  Target,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card } from '@/components/ui/Card'
import { UserAvatar } from '@/components/UserAvatar'
import { InstallAppCard } from '@/components/pwa/PwaStatus'
import { useAuth } from '@/lib/auth'
import { useHousehold } from '@/hooks/useHouseholdData'
import { useUiStore } from '@/stores/ui'

interface MenuItem {
  icon: LucideIcon
  label: string
  description: string
  to: string
}

const SECTIONS: { title: string; items: MenuItem[] }[] = [
  {
    title: 'Planificación y reportes',
    items: [
      { icon: BarChart3, label: 'Reportes e insights', description: 'Gráficos, evolución y exportar CSV', to: '/reportes' },
      { icon: Repeat, label: 'Gastos fijos', description: 'Alquiler, servicios, suscripciones', to: '/fijos' },
      { icon: CreditCard, label: 'Tarjetas de crédito', description: 'Cierres, vencimientos y cuotas', to: '/tarjetas' },
      { icon: Target, label: 'Ahorro y dólares', description: 'Cotizaciones ARS/USD y metas', to: '/metas' },
    ],
  },
  {
    title: 'Configuración',
    items: [
      { icon: Landmark, label: 'Cuentas', description: 'Banco, efectivo, billeteras', to: '/cuentas' },
      { icon: Tags, label: 'Categorías', description: 'Personalizar íconos y colores', to: '/categorias' },
      { icon: Users, label: 'Hogar y pareja', description: 'Integrantes, invitación y división', to: '/hogar' },
    ],
  },
]

export function MorePage() {
  const { user, isLocalMode, signOut } = useAuth()
  const { data: householdData } = useHousehold()
  const { openProfile } = useUiStore()

  const currentMember = householdData?.members.find((m) => m.user_id === user?.id)
  const displayName = currentMember?.profile.display_name ?? user?.displayName ?? 'Usuario'
  const avatarColor = currentMember?.profile.avatar_color ?? '#1d5c63'
  const avatarUrl = currentMember?.profile.avatar_url ?? null

  return (
    <div className="space-y-4">
      <PageHeader
        title="Más"
        action={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
            {isLocalMode ? <CloudOff className="size-3.5" /> : <Cloud className="size-3.5 text-brand" />}
            {isLocalMode ? 'Modo local' : 'En la nube'}
          </span>
        }
      />

      {/* Tarjeta de perfil + cerrar sesión */}
      <Card className="p-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openProfile}
            className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-1.5 text-left transition hover:bg-surface-muted/70 active:scale-[0.99]"
          >
            <UserAvatar name={displayName} color={avatarColor} avatarUrl={avatarUrl} size="md" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-bold leading-tight">{displayName}</p>
              <p className="truncate text-xs text-muted-foreground">
                {householdData?.household.name ?? 'Nuestro hogar'} · Editar perfil y tema
              </p>
            </div>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
          </button>

          {!isLocalMode && (
            <button
              type="button"
              onClick={() => void signOut()}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
              className="grid size-10 shrink-0 place-items-center rounded-xl border border-border bg-background/60 text-muted-foreground transition hover:border-expense/40 hover:bg-expense/10 hover:text-expense"
            >
              <LogOut className="size-4" />
            </button>
          )}
        </div>
      </Card>

      {/* Secciones agrupadas */}
      {SECTIONS.map((section) => (
        <div key={section.title} className="space-y-2">
          <p className="px-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80">
            {section.title}
          </p>
          <Card className="p-2">
            <ul>
              {section.items.map(({ icon: Icon, label, description, to }) => (
                <li key={to}>
                  <Link
                    to={to}
                    className="flex w-full items-center gap-3 rounded-xl p-3 text-left transition-colors hover:bg-surface-muted"
                  >
                    <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                      <Icon className="size-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{label}</p>
                      <p className="truncate text-xs text-muted-foreground">{description}</p>
                    </div>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      ))}

      <InstallAppCard />
    </div>
  )
}
