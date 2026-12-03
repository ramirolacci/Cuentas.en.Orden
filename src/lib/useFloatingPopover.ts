import { useCallback, useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react'

interface UseFloatingPopoverOptions {
  open: boolean
  triggerRef: RefObject<HTMLElement | null>
  popoverRef: RefObject<HTMLElement | null>
  /** Altura estimada del desplegable para decidir si abrir hacia abajo o hacia arriba. */
  estimatedHeight: number
  /** Si true, iguala el ancho del botón disparador (ideal para Select). */
  matchTriggerWidth?: boolean
  /** Ancho fijo preferido cuando matchTriggerWidth es false (ideal para DatePicker). */
  preferredWidth?: number
  /** Alineación horizontal cuando no iguala el ancho del disparador. */
  align?: 'left' | 'right'
  /** Margen mínimo respecto a los bordes de la pantalla. */
  margin?: number
  /** Separación entre el disparador y el popover. */
  offset?: number
}

export interface FloatingPopoverState {
  style: CSSProperties
  placement: 'bottom' | 'top'
  ready: boolean
}

/**
 * Calcula coordenadas `position: fixed` para un popover renderizado en Portal,
 * detectando automáticamente el espacio disponible arriba y abajo (incluyendo
 * `visualViewport` cuando se abre el teclado en iOS/Android) para evitar recortes.
 */
export function useFloatingPopover({
  open,
  triggerRef,
  popoverRef,
  estimatedHeight,
  matchTriggerWidth = false,
  preferredWidth = 288,
  align = 'right',
  margin = 12,
  offset = 6,
}: UseFloatingPopoverOptions): FloatingPopoverState {
  const [state, setState] = useState<FloatingPopoverState>({
    style: {},
    placement: 'bottom',
    ready: false,
  })

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current
    if (!trigger) return

    const rect = trigger.getBoundingClientRect()
    const vv = window.visualViewport
    const vw = vv?.width ?? window.innerWidth
    const vh = vv?.height ?? window.innerHeight
    const offsetTop = vv?.offsetTop ?? 0
    const offsetLeft = vv?.offsetLeft ?? 0

    const measuredHeight = popoverRef.current?.offsetHeight || estimatedHeight
    const neededHeight = Math.min(measuredHeight, estimatedHeight)

    const spaceBelow = offsetTop + vh - rect.bottom - margin - offset
    const spaceAbove = rect.top - offsetTop - margin - offset

    // Abre hacia abajo si entra cómodo o si abajo hay al menos el mismo espacio que arriba;
    // de lo contrario, se despliega hacia arriba.
    const placement: 'bottom' | 'top' =
      spaceBelow >= neededHeight || spaceBelow >= spaceAbove ? 'bottom' : 'top'

    const width = matchTriggerWidth
      ? Math.min(rect.width, vw - margin * 2)
      : Math.min(preferredWidth, vw - margin * 2)

    let left = align === 'right' ? rect.right - width : rect.left
    left = Math.max(offsetLeft + margin, Math.min(left, offsetLeft + vw - width - margin))

    const availableVertical = Math.max(140, Math.floor(placement === 'bottom' ? spaceBelow : spaceAbove))

    const style: CSSProperties = {
      position: 'fixed',
      left,
      width,
      zIndex: 70,
      maxHeight: availableVertical,
    }

    if (placement === 'bottom') {
      style.top = Math.min(rect.bottom + offset, offsetTop + vh - margin - 140)
    } else {
      style.bottom = Math.max(margin, window.innerHeight - rect.top + offset)
    }

    setState({ style, placement, ready: true })
  }, [triggerRef, popoverRef, estimatedHeight, matchTriggerWidth, preferredWidth, align, margin, offset])

  useLayoutEffect(() => {
    if (!open) {
      setState((prev) => (prev.ready ? { ...prev, ready: false } : prev))
      return
    }

    updatePosition()
    const raf = requestAnimationFrame(updatePosition)

    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    const vv = window.visualViewport
    vv?.addEventListener('resize', updatePosition)
    vv?.addEventListener('scroll', updatePosition)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
      vv?.removeEventListener('resize', updatePosition)
      vv?.removeEventListener('scroll', updatePosition)
    }
  }, [open, updatePosition])

  return state
}
