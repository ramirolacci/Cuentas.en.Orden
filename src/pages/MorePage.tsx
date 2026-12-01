import { ChevronRight, CreditCard, Landmark, Monitor, Moon, Repeat, Sun, Tags, Target, Users, type LucideIcon } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card } from '@/components/ui/Card'
import { useThemeStore, type ThemePreference } from '@/stores/theme'
import { cn } from '@/lib/utils'

const MENU: { icon: LucideIcon; label: string; description: string; phase: number }[] = [
  { icon: Users, label: 'Hogar y pareja', description: 'Invitar, división de gastos', phase: 1 },
  { icon: Landmark, label: 'Cuentas', description: 'Banco, efectivo, billeteras', phase: 1 },
  { icon: Tags, label: 'Categorías', description: 'Personalizar íconos y colores', phase: 1 },
  { icon: Repeat, label: 'Gastos fijos', description: 'Alquiler, servicios, suscripciones', phase: 2 },
  { icon: CreditCard, label: 'Tarjetas de crédito', description: 'Cierres, vencimientos y cuotas', phase: 2 },
  { icon: Target, label: 'Metas de ahorro', description: 'Vacaciones, fondo de emergencia', phase: 4 },
]

const THEMES: { value: ThemePreference; label: string; icon: LucideIcon }[] = [
  { value: 'light', label: 'Claro', icon: Sun },
  { value: 'dark', label: 'Oscuro', icon: Moon },
  { value: 'system', label: 'Sistema', icon: Monitor },
]

export function MorePage() {
  const { theme, setTheme } = useThemeStore()

  return (
    <div className="space-y-4 animate-fade-up">
      <PageHeader title="Más" />

      <Card className="p-2">
        <ul>
          {MENU.map(({ icon: Icon, label, description, phase }) => (
            <li key={label}>
              <button className="flex w-full items-center gap-3 rounded-xl p-3 text-left transition-colors hover:bg-surface-muted">
                <div className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand">
                  <Icon className="size-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{label}</p>
                  <p className="truncate text-xs text-muted-foreground">{description}</p>
                </div>
                <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                  Fase {phase}
                </span>
                <ChevronRight className="size-4 text-muted-foreground" />
              </button>
            </li>
          ))}
        </ul>
      </Card>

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

      <p className="pt-2 text-center text-xs text-muted-foreground">Cuentas en Orden · v0.1.0</p>
    </div>
  )
}
