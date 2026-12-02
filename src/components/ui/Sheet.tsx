import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface SheetProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  panelClassName?: string
}

/**
 * Panel inferior deslizable (bottom sheet) en móvil; modal centrado en escritorio.
 * Se monta con createPortal en document.body para cubrir siempre el 100% de la pantalla
 * (sin quedar atrapado por contenedores con transform/animation).
 */
export function Sheet({ open, onClose, title, children, panelClassName }: SheetProps) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  return createPortal(
    <div className={cn('fixed inset-0 z-50', !open && 'pointer-events-none')} aria-hidden={!open}>
      <div
        className={cn('absolute inset-0 bg-black/40 transition-opacity duration-300', open ? 'opacity-100' : 'opacity-0')}
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          'no-scrollbar absolute inset-x-0 bottom-0 max-h-[92dvh] overflow-y-auto rounded-t-3xl bg-surface pb-safe shadow-2xl transition-transform duration-300 ease-out',
          'md:inset-x-auto md:bottom-auto md:left-1/2 md:top-1/2 md:w-full md:max-w-md md:-translate-x-1/2 md:rounded-3xl',
          open ? 'translate-y-0 md:-translate-y-1/2' : 'translate-y-full md:translate-y-[100vh]',
          panelClassName,
        )}
      >
        <div className="sticky top-0 z-10 rounded-t-3xl bg-surface px-5 pt-3 pb-2">
          <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-border md:hidden" />
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">{title}</h2>
            <button onClick={onClose} className="grid size-9 place-items-center rounded-full hover:bg-surface-muted" aria-label="Cerrar">
              <X className="size-5" />
            </button>
          </div>
        </div>
        <div className="px-5 pb-6">{children}</div>
      </div>
    </div>,
    document.body,
  )
}
