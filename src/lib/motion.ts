import { useLayoutEffect, type RefObject } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Aplica animaciones suaves de entrada y ScrollTrigger reveal a cualquier página
 * montada dentro de `containerRef`. Se limpia automáticamente al cambiar de ruta.
 *
 * Convenciones de atributos:
 *  - data-anim="header"  → cabecera de página (fade + y sutil)
 *  - data-anim="hero"    → tarjeta protagonista (fade + y + scale sutil)
 *  - data-anim="reveal"  → tarjetas/bloques con ScrollTrigger reveal escalonado
 *  - data-anim="stagger" → hijos directos animados en cascada suave
 */
export function usePageMotion(containerRef: RefObject<HTMLElement | null>, routeKey: string) {
  useLayoutEffect(() => {
    const root = containerRef.current
    if (!root || prefersReducedMotion()) return

    // Subir al inicio suavemente al cambiar de pantalla
    window.scrollTo({ top: 0 })

    const ctx = gsap.context(() => {
      // 1. Cabecera
      const headers = root.querySelectorAll('[data-anim="header"]')
      if (headers.length > 0) {
        gsap.fromTo(
          headers,
          { autoAlpha: 0, y: 10 },
          { autoAlpha: 1, y: 0, duration: 0.42, ease: 'power3.out', clearProps: 'transform,visibility' },
        )
      }

      // 2. Tarjetas hero
      const heroes = root.querySelectorAll('[data-anim="hero"]')
      if (heroes.length > 0) {
        gsap.fromTo(
          heroes,
          { autoAlpha: 0, y: 16, scale: 0.985 },
          {
            autoAlpha: 1,
            y: 0,
            scale: 1,
            duration: 0.55,
            delay: 0.05,
            ease: 'power3.out',
            clearProps: 'transform,visibility',
          },
        )
      }

      // 3. ScrollTrigger batch reveal para tarjetas y bloques
      const reveals = gsap.utils.toArray<HTMLElement>('[data-anim="reveal"]', root)
      if (reveals.length > 0) {
        gsap.set(reveals, { autoAlpha: 0, y: 16 })
        ScrollTrigger.batch(reveals, {
          start: 'top 93%',
          once: true,
          onEnter: (batch) => {
            gsap.to(batch, {
              autoAlpha: 1,
              y: 0,
              duration: 0.48,
              stagger: 0.06,
              ease: 'power3.out',
              clearProps: 'transform,visibility',
            })
          },
        })
      }

      // 4. Stagger para listas marcadas explícitamente
      const staggerContainers = root.querySelectorAll('[data-anim="stagger"]')
      staggerContainers.forEach((container) => {
        const items = Array.from(container.children)
        if (items.length === 0) return
        gsap.fromTo(
          items,
          { autoAlpha: 0, y: 10 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.38,
            stagger: 0.04,
            ease: 'power2.out',
            clearProps: 'transform,visibility',
            scrollTrigger: {
              trigger: container,
              start: 'top 92%',
              once: true,
            },
          },
        )
      })
    }, root)

    // Refrescar posiciones de ScrollTrigger tras el primer frame (lazy pages / charts)
    const raf = requestAnimationFrame(() => ScrollTrigger.refresh())

    return () => {
      cancelAnimationFrame(raf)
      ctx.revert()
    }
  }, [containerRef, routeKey])
}

export { gsap, ScrollTrigger }
