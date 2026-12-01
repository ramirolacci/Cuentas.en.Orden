import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, RotateCcw } from 'lucide-react'
import { Button } from './Button'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary:', error, info)
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <div className="grid min-h-dvh place-items-center px-6 text-center">
        <div className="max-w-sm space-y-4">
          <div className="mx-auto grid size-16 place-items-center rounded-3xl bg-expense/15 text-expense">
            <AlertTriangle className="size-8" />
          </div>
          <h1 className="text-xl font-extrabold">Algo salió mal</h1>
          <p className="text-sm text-muted-foreground">
            Ocurrió un error inesperado en la interfaz. Tus datos están seguros en la base.
          </p>
          <Button onClick={() => window.location.reload()}>
            <RotateCcw className="size-4" /> Recargar app
          </Button>
        </div>
      </div>
    )
  }
}
