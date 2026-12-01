import { ArrowLeftRight, Search } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { EmptyState } from '@/components/ui/EmptyState'

export function TransactionsPage() {
  return (
    <div className="animate-fade-up">
      <PageHeader title="Movimientos" />
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          placeholder="Buscar por nota, categoría o monto…"
          className="h-12 w-full rounded-xl border border-border bg-surface pl-12 pr-4 text-[15px] placeholder:text-muted-foreground focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
        />
      </div>
      <EmptyState
        icon={ArrowLeftRight}
        title="Todavía no hay movimientos"
        description="Tocá el botón + para cargar tu primer gasto o ingreso. Lleva menos de 5 segundos."
      />
    </div>
  )
}
