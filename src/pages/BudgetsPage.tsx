import { AlertTriangle } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card } from '@/components/ui/Card'
import { Progress } from '@/components/ui/Progress'
import { CategoryIcon } from '@/components/CategoryIcon'
import { formatMoney } from '@/lib/money'
import { demoBudgets } from '@/features/demo/sampleData'
import { PreviewBanner } from './HomePage'

export function BudgetsPage() {
  return (
    <div className="space-y-4 animate-fade-up">
      <PageHeader title="Presupuestos" subtitle="Límites por categoría" />
      <PreviewBanner />
      <div className="grid gap-3 md:grid-cols-2">
        {demoBudgets.map((b) => {
          const pct = Math.round((b.spent / b.limit) * 100)
          const over = b.spent > b.limit
          return (
            <Card key={b.id}>
              <div className="mb-3 flex items-center gap-3">
                <CategoryIcon icon={b.icon} color={b.color} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{b.name}</p>
                  <p className="text-xs text-muted-foreground tabular">
                    {formatMoney(b.spent, 'ARS', { compact: true })} de {formatMoney(b.limit, 'ARS', { compact: true })}
                  </p>
                </div>
                <span className={over ? 'text-sm font-bold text-expense' : 'text-sm font-bold text-muted-foreground'}>{pct}%</span>
              </div>
              <Progress value={b.spent} max={b.limit} label={b.name} />
              {over ? (
                <p className="mt-2 flex items-center gap-1 text-xs font-medium text-expense">
                  <AlertTriangle className="size-3.5" /> Excedido por {formatMoney(b.spent - b.limit, 'ARS', { compact: true })}
                </p>
              ) : (
                <p className="mt-2 text-xs text-muted-foreground tabular">
                  Quedan {formatMoney(b.limit - b.spent, 'ARS', { compact: true })}
                </p>
              )}
            </Card>
          )
        })}
      </div>
    </div>
  )
}
