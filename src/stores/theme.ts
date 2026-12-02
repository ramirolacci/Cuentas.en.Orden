import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ThemePreference = 'light' | 'dark'

interface ThemeState {
  theme: ThemePreference
  setTheme: (theme: ThemePreference) => void
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: 'light',
      setTheme: (theme) => {
        set({ theme })
        applyTheme(theme)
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

export function applyTheme(theme: ThemePreference) {
  const isDark = theme === 'dark'
  document.documentElement.classList.toggle('dark', isDark)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark ? '#0d1b1e' : '#1d5c63')
}

/** Aplica el tema guardado al iniciar la app. */
export function initTheme() {
  applyTheme(useThemeStore.getState().theme)
}
