import { useState, type FormEvent } from 'react'
import { Home, KeyRound } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Logo } from '@/components/layout/AppShell'
import { useHouseholdMutations } from '@/hooks/useHouseholdData'
import { cn } from '@/lib/utils'

export function OnboardingPage() {
  const { create, join } = useHouseholdMutations()
  const [tab, setTab] = useState<'create' | 'join'>('create')
  const [name, setName] = useState('Nuestro hogar')
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    try {
      await create.mutateAsync(name)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos crear el hogar.')
    }
  }

  const handleJoin = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    try {
      await join.mutateAsync(code)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Código inválido o vencido.')
    }
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm space-y-6 animate-fade-up">
        <div className="flex flex-col items-center text-center">
          <Logo />
          <h1 className="mt-4 text-2xl font-extrabold">Armemos tu hogar</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Creá un espacio compartido nuevo o unite al de tu pareja con un código.
          </p>
        </div>

        <Card className="p-5">
          <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-surface-muted p-1">
            <button
              type="button"
              onClick={() => {
                setTab('create')
                setError(null)
              }}
              className={cn(
                'flex h-9 items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition-all',
                tab === 'create' ? 'bg-surface text-foreground shadow-sm' : 'text-muted-foreground',
              )}
            >
              <Home className="size-4" /> Crear hogar
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('join')
                setError(null)
              }}
              className={cn(
                'flex h-9 items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition-all',
                tab === 'join' ? 'bg-surface text-foreground shadow-sm' : 'text-muted-foreground',
              )}
            >
              <KeyRound className="size-4" /> Tengo código
            </button>
          </div>

          {tab === 'create' ? (
            <form onSubmit={handleCreate} className="space-y-4">
              <Input
                label="Nombre del hogar"
                placeholder="Ej: Casa Rami y Sofi"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              {error && <p className="rounded-xl bg-expense/10 px-3 py-2 text-xs font-medium text-expense">{error}</p>}
              <Button type="submit" block size="lg" disabled={create.isPending}>
                {create.isPending ? 'Creando…' : 'Crear y empezar'}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleJoin} className="space-y-4">
              <Input
                label="Código de invitación"
                placeholder="Ej: A1B2C3D4"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                required
              />
              {error && <p className="rounded-xl bg-expense/10 px-3 py-2 text-xs font-medium text-expense">{error}</p>}
              <Button type="submit" block size="lg" disabled={join.isPending || code.trim().length < 4}>
                {join.isPending ? 'Uniéndote…' : 'Unirme al hogar'}
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  )
}
