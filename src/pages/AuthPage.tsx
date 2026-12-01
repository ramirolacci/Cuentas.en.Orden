import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Logo } from '@/components/layout/AppShell'
import { useAuth } from '@/lib/auth'
import { cn } from '@/lib/utils'

export function AuthPage() {
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setInfo(null)
    setSubmitting(true)
    try {
      if (mode === 'login') {
        await signIn(email, password)
      } else {
        if (!displayName.trim()) {
          setError('Escribí tu nombre para identificarte en el hogar.')
          return
        }
        const res = await signUp(email, password, displayName)
        if (res.needsConfirmation) {
          setInfo('¡Cuenta creada! Revisá tu correo para confirmarla y luego iniciá sesión.')
          setMode('login')
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ocurrió un error. Intentá de nuevo.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm space-y-6 animate-fade-up">
        <div className="flex flex-col items-center text-center">
          <Logo />
          <p className="mt-2 text-sm text-muted-foreground">Las finanzas de la pareja, claras y compartidas.</p>
        </div>

        <Card className="p-5">
          <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-surface-muted p-1">
            {(['login', 'register'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m)
                  setError(null)
                }}
                className={cn(
                  'h-9 rounded-lg text-sm font-semibold transition-all',
                  mode === m ? 'bg-surface text-foreground shadow-sm' : 'text-muted-foreground',
                )}
              >
                {m === 'login' ? 'Ingresar' : 'Crear cuenta'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <Input
                label="Tu nombre"
                placeholder="Ej: Ramiro"
                autoComplete="name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
              />
            )}
            <Input
              label="Email"
              type="email"
              placeholder="vos@ejemplo.com"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input
              label="Contraseña"
              type="password"
              placeholder="Mínimo 6 caracteres"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
            />

            {error && <p className="rounded-xl bg-expense/10 px-3 py-2 text-xs font-medium text-expense">{error}</p>}
            {info && <p className="rounded-xl bg-brand-soft/60 px-3 py-2 text-xs font-medium text-brand">{info}</p>}

            <Button type="submit" block size="lg" disabled={submitting}>
              {submitting ? 'Cargando…' : mode === 'login' ? 'Ingresar' : 'Crear cuenta'}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  )
}
