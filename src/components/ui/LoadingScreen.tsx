import { cn } from '@/lib/utils'

interface LoadingScreenProps {
  message?: string
  fullScreen?: boolean
}

/** Pantalla de carga unificada (usada en inicio de sesión y carga diferida de pantallas). */
export function LoadingScreen({ message = 'Cargando…', fullScreen = false }: LoadingScreenProps) {
  return (
    <div className={cn('grid place-items-center', fullScreen ? 'min-h-dvh' : 'min-h-[65dvh]')}>
      <div className="flex flex-col items-center gap-3 animate-fade-up">
        <img src="/favicon.svg" alt="" className="size-12 animate-pulse" />
        <p className="text-sm font-medium text-muted-foreground">{message}</p>
      </div>
    </div>
  )
}
