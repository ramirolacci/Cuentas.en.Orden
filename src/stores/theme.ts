import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ThemePreference = 'light' | 'dark'

interface ThemeState {
  theme: ThemePreference
  setTheme: (theme: ThemePreference) => void
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      theme: 'light',
      setTheme: (theme) => {
        if (get().theme === theme) return
        set({ theme })
        applyTheme(theme, true)
      },
    }),
    {
      name: 'cuentas-theme',
      merge: (persisted, current) => {
        const stored = (persisted as Partial<ThemeState> | undefined)?.theme
        const valid: ThemePreference = stored === 'dark' ? 'dark' : 'light'
        return { ...current, theme: valid }
      },
    },
  ),
)

let transitionTimer: number | undefined

function commitThemeDom(theme: ThemePreference) {
  const isDark = theme === 'dark'
  document.documentElement.classList.toggle('dark', isDark)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark ? '#0d1b1e' : '#1d5c63')
}

export function applyTheme(theme: ThemePreference, animate = false) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!animate || reduced) {
    commitThemeDom(theme)
    return
  }

  // Cross-fade nativo por GPU (Chrome/Edge/Safari modernos)
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown }
  if (typeof doc.startViewTransition === 'function') {
    doc.startViewTransition(() => commitThemeDom(theme))
    return
  }

  // Fallback suave por CSS temporal para otros navegadores
  const root = document.documentElement
  root.classList.add('theme-transitioning')
  commitThemeDom(theme)
  window.clearTimeout(transitionTimer)
  transitionTimer = window.setTimeout(() => {
    root.classList.remove('theme-transitioning')
  }, 360)
}

/** Aplica el tema guardado al iniciar la app (sin transición para evitar flash). */
export function initTheme() {
  applyTheme(useThemeStore.getState().theme, false)
}
