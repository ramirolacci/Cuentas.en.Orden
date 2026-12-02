import { Capacitor } from '@capacitor/core'
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'
import { SplashScreen } from '@capacitor/splash-screen'
import { StatusBar, Style } from '@capacitor/status-bar'

export const isNativeApp = () => Capacitor.isNativePlatform()

/** Inicializa barra de estado y oculta el splash cuando la app ya montó. */
export async function initNativeBridge() {
  if (!isNativeApp()) return
  try {
    const isDark = document.documentElement.classList.contains('dark')
    await StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light })
    if (Capacitor.getPlatform() === 'android') {
      await StatusBar.setBackgroundColor({ color: isDark ? '#0d1b1e' : '#1d5c63' })
    }
    await SplashScreen.hide({ fadeOutDuration: 250 })
  } catch {
    // Ignorar en entornos sin soporte completo
  }
}

/** Feedback háptico sutil en acciones clave (solo en Android/iOS nativo). */
export async function hapticTap(style: 'light' | 'medium' = 'light') {
  if (!isNativeApp()) return
  try {
    await Haptics.impact({ style: style === 'medium' ? ImpactStyle.Medium : ImpactStyle.Light })
  } catch {
    // ignore
  }
}

export async function hapticSuccess() {
  if (!isNativeApp()) return
  try {
    await Haptics.notification({ type: NotificationType.Success })
  } catch {
    // ignore
  }
}
