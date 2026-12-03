import { useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns'
import { es } from 'date-fns/locale'
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

interface DatePickerProps {
  label?: string
  required?: boolean
  /** Formato ISO "YYYY-MM-DD" o vacío "" si es opcional */
  value: string
  onChange: (isoDate: string) => void
  placeholder?: string
  clearable?: boolean
  openUp?: boolean
  className?: string
}

const WEEKDAYS = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do']

/**
 * Selector de fecha con calendario desplegable estilizado según la paleta de la app.
 */
export function DatePicker({
  label,
  required = false,
  value,
  onChange,
  placeholder = 'Elegir fecha',
  clearable = false,
  openUp = false,
  className,
}: DatePickerProps) {
  const [open, setOpen] = useState(false)
  const selectedDate = useMemo(() => (value ? parseISO(value) : null), [value])
  const [viewMonth, setViewMonth] = useState<Date>(() => selectedDate ?? new Date())
  const rootRef = useRef<HTMLDivElement>(null)
  const id = useId()

  useEffect(() => {
    if (open) setViewMonth(selectedDate ?? new Date())
  }, [open, selectedDate])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(viewMonth), { weekStartsOn: 1 })
    const end = endOfWeek(endOfMonth(viewMonth), { weekStartsOn: 1 })
    return eachDayOfInterval({ start, end })
  }, [viewMonth])

  const selectDay = (d: Date) => {
    onChange(format(d, 'yyyy-MM-dd'))
    setOpen(false)
  }

  return (
    <div ref={rootRef} className={cn('space-y-1.5', className)}>
      {label && (
        <label htmlFor={id} className="block text-sm font-semibold">
          {label}
          {required && <span className="ml-0.5 text-expense" aria-hidden="true">*</span>}
        </label>
      )}
      <div className="relative">
        <button
          id={id}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className={cn(
            'flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3.5 text-left text-sm font-medium transition-all',
            'hover:border-brand/60 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20',
            open && 'border-brand ring-2 ring-brand/20',
          )}
        >
          <span className={cn('tabular', !selectedDate && 'text-muted-foreground')}>
            {selectedDate ? format(selectedDate, 'dd/MM/yyyy') : placeholder}
          </span>
          <Calendar className={cn('size-4 shrink-0', open ? 'text-brand' : 'text-muted-foreground')} />
        </button>

        {open && (
          <div
            role="dialog"
            aria-label="Elegir fecha"
            className={cn(
              'absolute right-0 z-50 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-border bg-surface p-3.5 shadow-xl animate-fade-up',
              openUp ? 'bottom-full mb-1' : 'top-full mt-1',
            )}
          >
          {/* Cabecera mes */}
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setViewMonth((m) => subMonths(m, 1))}
              aria-label="Mes anterior"
              className="grid size-8 place-items-center rounded-xl text-muted-foreground transition hover:bg-surface-muted hover:text-foreground"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="text-sm font-bold capitalize">
              {format(viewMonth, 'MMMM yyyy', { locale: es })}
            </span>
            <button
              type="button"
              onClick={() => setViewMonth((m) => addMonths(m, 1))}
              aria-label="Mes siguiente"
              className="grid size-8 place-items-center rounded-xl text-muted-foreground transition hover:bg-surface-muted hover:text-foreground"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>

          {/* Días de la semana */}
          <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-bold text-muted-foreground">
            {WEEKDAYS.map((w) => (
              <span key={w} className="py-1">
                {w}
              </span>
            ))}
          </div>

          {/* Grilla de días */}
          <div className="grid grid-cols-7 gap-1">
            {days.map((day) => {
              const inMonth = isSameMonth(day, viewMonth)
              const selected = selectedDate ? isSameDay(day, selectedDate) : false
              const today = isToday(day)
              return (
                <button
                  key={day.toISOString()}
                  type="button"
                  onClick={() => selectDay(day)}
                  className={cn(
                    'tabular grid size-8 place-items-center rounded-xl text-xs font-semibold transition-all',
                    !inMonth && 'text-muted-foreground/40',
                    inMonth && !selected && 'text-foreground hover:bg-surface-muted',
                    today && !selected && 'ring-2 ring-accent text-brand font-bold',
                    selected && 'bg-brand font-bold text-brand-foreground shadow-sm',
                  )}
                >
                  {format(day, 'd')}
                </button>
              )
            })}
          </div>

          {/* Pie rápido: Hoy / Quitar */}
          <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5">
            <span className="text-[11px] text-muted-foreground capitalize">
              {selectedDate ? format(selectedDate, "EEE d 'de' MMM", { locale: es }) : 'Sin fecha'}
            </span>
            <div className="flex items-center gap-1.5">
              {clearable && value && (
                <button
                  type="button"
                  onClick={() => {
                    onChange('')
                    setOpen(false)
                  }}
                  className="rounded-lg px-2 py-1 text-xs font-semibold text-muted-foreground transition hover:bg-surface-muted hover:text-foreground"
                >
                  Quitar
                </button>
              )}
              <button
                type="button"
                onClick={() => selectDay(new Date())}
                className="rounded-lg bg-brand-soft px-2.5 py-1 text-xs font-bold text-brand transition hover:bg-brand hover:text-brand-foreground"
              >
                Hoy
              </button>
            </div>
          </div>
        </div>
        )}
      </div>
    </div>
  )
}
