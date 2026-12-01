import { addMonths, format, subMonths } from 'date-fns'
import { es } from 'date-fns/locale'
import { ChevronLeft, ChevronRight } from 'lucide-react'

interface Props {
  date: Date
  onChange: (next: Date) => void
}

/** Selector de mes compacto: < diciembre 2026 > */
export function MonthSwitcher({ date, onChange }: Props) {
  return (
    <div className="inline-flex items-center gap-1 rounded-xl border border-border bg-surface p-1 shadow-xs">
      <button
        type="button"
        onClick={() => onChange(subMonths(date, 1))}
        aria-label="Mes anterior"
        className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-surface-muted hover:text-foreground"
      >
        <ChevronLeft className="size-4" />
      </button>
      <span className="min-w-28 text-center text-sm font-bold capitalize">
        {format(date, 'MMM yyyy', { locale: es })}
      </span>
      <button
        type="button"
        onClick={() => onChange(addMonths(date, 1))}
        aria-label="Mes siguiente"
        className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-surface-muted hover:text-foreground"
      >
        <ChevronRight className="size-4" />
      </button>
    </div>
  )
}
