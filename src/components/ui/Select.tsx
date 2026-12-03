import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown } from 'lucide-react'
import { useFloatingPopover } from '@/lib/useFloatingPopover'
import { cn } from '@/lib/utils'

export interface SelectOption {
  value: string
  label: string
  sublabel?: string
  dotColor?: string
}

interface SelectProps {
  label?: string
  required?: boolean
  value: string
  onChange: (value: string) => void
  options: SelectOption[]
  placeholder?: string
  disabled?: boolean
  /** @deprecated La dirección (arriba/abajo) ahora se detecta automáticamente según el espacio disponible. */
  openUp?: boolean
  className?: string
}

/**
 * Desplegable estilizado con el design system de Cuentas en Orden
 * (reemplaza al <select> nativo del sistema).
 * Se renderiza en Portal con detección automática de espacio arriba/abajo.
 */
export function Select({
  label,
  required = false,
  value,
  onChange,
  options,
  placeholder = 'Elegir…',
  disabled = false,
  className,
}: SelectProps) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const popoverRef = useRef<HTMLUListElement>(null)
  const id = useId()

  const selected = options.find((o) => o.value === value)
  const estimatedHeight = Math.min(232, Math.max(88, options.length * 40 + 12))

  const { style, ready } = useFloatingPopover({
    open,
    triggerRef,
    popoverRef,
    estimatedHeight,
    matchTriggerWidth: true,
    align: 'left',
  })

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node
      if (!triggerRef.current?.contains(target) && !popoverRef.current?.contains(target)) {
        setOpen(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const maxH = typeof style.maxHeight === 'number' ? Math.min(232, style.maxHeight) : 232

  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <label htmlFor={id} className="block text-sm font-semibold">
          {label}
          {required && (
            <span className="ml-0.5 text-expense" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <div className="relative">
        <button
          ref={triggerRef}
          id={id}
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className={cn(
            'flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3.5 text-left text-sm font-medium transition-all',
            'hover:border-brand/60 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20',
            open && 'border-brand ring-2 ring-brand/20',
            disabled && 'opacity-60',
          )}
        >
          <span className="flex min-w-0 items-center gap-2">
            {selected?.dotColor && (
              <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: selected.dotColor }} />
            )}
            <span className={cn('truncate', !selected && 'text-muted-foreground')}>
              {selected ? selected.label : placeholder}
            </span>
          </span>
          <ChevronDown
            className={cn(
              'size-4 shrink-0 text-muted-foreground transition-transform duration-200',
              open && 'rotate-180 text-brand',
            )}
          />
        </button>

        {open &&
          createPortal(
            <ul
              ref={popoverRef}
              role="listbox"
              style={{ ...style, maxHeight: maxH, visibility: ready ? 'visible' : 'hidden' }}
              className="no-scrollbar overflow-y-auto rounded-xl border border-border bg-surface p-1 shadow-xl animate-fade-up"
            >
              {options.map((opt) => {
                const isSelected = opt.value === value
                return (
                  <li key={opt.value} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onClick={() => {
                        onChange(opt.value)
                        setOpen(false)
                      }}
                      className={cn(
                        'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors',
                        isSelected
                          ? 'bg-brand-soft font-bold text-brand'
                          : 'font-medium text-foreground hover:bg-surface-muted/70',
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        {opt.dotColor && (
                          <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: opt.dotColor }} />
                        )}
                        <span className="truncate">{opt.label}</span>
                        {opt.sublabel && <span className="shrink-0 text-xs text-muted-foreground">{opt.sublabel}</span>}
                      </span>
                      {isSelected && <Check className="size-4 shrink-0 text-brand" />}
                    </button>
                  </li>
                )
              })}
              {options.length === 0 && (
                <li className="px-3 py-2 text-center text-xs text-muted-foreground">Sin opciones disponibles</li>
              )}
            </ul>,
            document.body,
          )}
      </div>
    </div>
  )
}
