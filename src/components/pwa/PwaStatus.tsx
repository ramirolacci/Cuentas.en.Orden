import { useEffect, useState } from 'react'
import { Download, WifiOff } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

/** Banner discreto cuando el dispositivo pierde conexión a internet. */
export function OfflineBanner() {
  const [online, setOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true))

  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])

  if (online) return null

  return (
    <div
      role="status"
      className="sticky top-0 z-40 flex items-center justify-center gap-2 bg-warning px-4 py-2 text-xs font-bold text-white"
    >
      <WifiOff className="size-3.5" /> Sin conexión — mostrando datos guardados
    </div>
  )
}

/** Tarjeta para instalar la app en el celular o escritorio (PWA). */
export function InstallAppCard() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(display-mode: standalone)').matches : false,
  )

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setDeferred(e as BeforeInstallPromptEvent)
    }
    const onInstalled = () => {
      setInstalled(true)
      setDeferred(null)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (installed) return null

  const handleInstall = async () => {
    if (!deferred) return
    await deferred.prompt()
    const choice = await deferred.userChoice
    if (choice.outcome === 'accepted') setDeferred(null)
  }

  return (
    <Card className="flex items-center gap-3 border-brand/30 bg-brand-soft/30">
      <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand text-brand-foreground">
        <Download className="size-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold">Instalar en tu celular</p>
        <p className="text-xs text-muted-foreground">
          {deferred
            ? 'Abrila como una app nativa desde tu pantalla de inicio.'
            : 'En iPhone: Compartir → «Agregar a inicio». En Android: menú ⋮ → «Instalar app».'}
        </p>
      </div>
      {deferred && (
        <Button size="sm" onClick={handleInstall}>
          Instalar
        </Button>
      )}
    </Card>
  )
}
