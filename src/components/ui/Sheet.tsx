import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { gsap } from '@/lib/motion'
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
 * Animado con GSAP (aparición y desaparición suaves) y montado con createPortal en document.body.
 */
export function Sheet({ open, onClose, title, children, panelClassName }: SheetProps) {
  const [rendered, setRendered] = useState(open)
  const backdropRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open) setRendered(true)
  }, [open])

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

  useLayoutEffect(() => {
    if (!rendered) return
    const backdrop = backdropRef.current
    const panel = panelRef.current
    if (!backdrop || !panel) return

    const isDesktop = window.matchMedia('(min-width: 768px)').matches
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    gsap.killTweensOf([backdrop, panel])

    if (open) {
      if (reduced) {
        gsap.set(backdrop, { opacity: 1 })
        gsap.set(panel, { opacity: 1, y: 0, scale: 1 })
        return
      }
      gsap.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.24, ease: 'power2.out' })
      if (isDesktop) {
        gsap.fromTo(
          panel,
          { opacity: 0, y: 14, scale: 0.96 },
          { opacity: 1, y: 0, scale: 1, duration: 0.3, ease: 'power3.out' },
        )
      } else {
        gsap.fromTo(panel, { y: '100%' }, { y: '0%', duration: 0.34, ease: 'power3.out' })
      }
    } else {
      if (reduced) {
        setRendered(false)
        return
      }
      gsap.to(backdrop, { opacity: 0, duration: 0.2, ease: 'power2.in' })
      if (isDesktop) {
        gsap.to(panel, {
          opacity: 0,
          y: 10,
          scale: 0.97,
          duration: 0.2,
          ease: 'power2.in',
          onComplete: () => setRendered(false),
        })
      } else {
        gsap.to(panel, {
          y: '100%',
          duration: 0.24,
          ease: 'power2.in',
          onComplete: () => setRendered(false),
        })
      }
    }
  }, [open, rendered])

  if (!rendered) return null

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-4">
      <div ref={backdropRef} className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          'no-scrollbar relative z-10 max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl bg-surface pb-safe shadow-2xl',
          'md:max-w-md md:rounded-3xl',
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
