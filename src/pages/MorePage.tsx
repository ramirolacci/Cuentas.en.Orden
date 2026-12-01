import { Link } from 'react-router-dom'
import {
  BarChart3,
  ChevronRight,
  Cloud,
  CloudOff,
  CreditCard,
  Landmark,
  Monitor,
  Moon,
  Repeat,
  Sun,
  Tags,
  Target,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card } from '@/components/ui/Card'
import { InstallAppCard } from '@/components/pwa/PwaStatus'
import { useAuth } from '@/lib/auth'
import { useThemeStore, type ThemePreference } from '@/stores/theme'
import { cn } from '@/lib/utils'

interface MenuItem {
  icon: LucideIcon
  label: string
  description: string
  to?: string
  phase?: number
}

const MENU: MenuItem[] = [
  { icon: Users, label: 'Hogar y pareja', description: 'Integrantes, invitación y división', to: '/hogar' },
  { icon: Landmark, label: 'Cuentas', description: 'Banco, efectivo, billeteras', to: '/cuentas' },
  { icon: Tags, label: 'Categorías', description: 'Personalizar íconos y colores', to: '/categorias' },
  { icon: Repeat, label: 'Gastos fijos', description: 'Alquiler, servicios, suscripciones', to: '/fijos' },
  { icon: CreditCard, label: 'Tarjetas de crédito', description: 'Cierres, vencimientos y cuotas', to: '/tarjetas' },
  { icon: Target, label: 'Ahorro y dólares', description: 'Cotizaciones ARS/USD y metas', to: '/metas' },
  { icon: BarChart3, label: 'Reportes e insights', description: 'Gráficos, evolución y exportar CSV', to: '/reportes' },
]

const THEMES: { value: ThemePreference; label: string; icon: LucideIcon }[] = [
  { value: 'light', label: 'Claro', icon: Sun },
  { value: 'dark', label: 'Oscuro', icon: Moon },
  { value: 'system', label: 'Sistema', icon: Monitor },
]

export function MorePage() {
  const { isLocalMode } = useAuth()
  const { theme, setTheme } = useThemeStore()

  return (
    <div className="space-y-4 animate-fade-up">
      <PageHeader
        title="Más"
        action={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
            {isLocalMode ? <CloudOff className="size-3.5" /> : <Cloud className="size-3.5 text-brand" />}
            {isLocalMode ? 'Modo local' : 'En la nube'}
          </span>
        }
      />

      <Card className="p-2">
        <ul>
          {MENU.map(({ icon: Icon, label, description, to, phase }) => {
            const inner = (
              <>
                <div className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand">
                  <Icon className="size-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{label}</p>
                  <p className="truncate text-xs text-muted-foreground">{description}</p>
                </div>
                {phase && (
                  <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                    Fase {phase}
                  </span>
                )}
                <ChevronRight className="size-4 text-muted-foreground" />
              </>
            )

            return (
              <li key={label}>
                {to ? (
                  <Link
                    to={to}
                    className="flex w-full items-center gap-3 rounded-xl p-3 text-left transition-colors hover:bg-surface-muted"
                  >
                    {inner}
                  </Link>
                ) : (
                  <div className="flex w-full items-center gap-3 rounded-xl p-3 text-left opacity-60">
                    {inner}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </Card>

      <InstallAppCard />

      <Card>
        <p className="mb-3 font-semibold">Apariencia</p>
        <div className="grid grid-cols-3 gap-2">
          {THEMES.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              onClick={() => setTheme(value)}
              aria-pressed={theme === value}
              className={cn(
                'flex flex-col items-center gap-1.5 rounded-xl border-2 py-3 text-sm font-semibold transition-all',
                theme === value ? 'border-brand bg-brand-soft/50 text-brand' : 'border-border text-muted-foreground hover:bg-surface-muted',
              )}
            >
              <Icon className="size-5" />
              {label}
            </button>
          ))}
        </div>
      </Card>

      <div className="flex items-center justify-center gap-3 pt-2 text-xs text-muted-foreground">
        <span>Cuentas en Orden · v1.0</span>
        <span>·</span>
        <Link to="/privacidad" className="underline hover:text-foreground">
          Privacidad
        </Link>
      </div>
    </div>
  )
}
