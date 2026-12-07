import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Camera, LogOut, Moon, Sun, Trash2 } from 'lucide-react'
import { Sheet } from '@/components/ui/Sheet'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { UserAvatar } from '@/components/UserAvatar'
import { useAuth } from '@/lib/auth'
import { useHousehold, useHouseholdMutations } from '@/hooks/useHouseholdData'
import { formatMoneyInputLive, parseMoneyInput } from '@/lib/money'
import { useThemeStore } from '@/stores/theme'
import { toast } from '@/stores/toast'
import { cn } from '@/lib/utils'

const AVATAR_COLORS = ['#1d5c63', '#009EE3', '#ea580c', '#dc2626', '#7c3aed', '#0f7a56', '#db2777', '#475569']

interface Props {
  open: boolean
  onClose: () => void
}

/** Recorta al centro y comprime una imagen local a 256x256 JPEG (~15 KB) para guardar en perfil. */
function compressAvatarImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('No pudimos leer la imagen.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Formato de imagen inválido.'))
      img.onload = () => {
        const size = 256
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')
        if (!ctx) return reject(new Error('Error procesando imagen.'))

        const minSide = Math.min(img.width, img.height)
        const sx = (img.width - minSide) / 2
        const sy = (img.height - minSide) / 2
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size)
        resolve(canvas.toDataURL('image/jpeg', 0.82))
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  })
}

export function ProfileModal({ open, onClose }: Props) {
  const { user, isLocalMode, signOut } = useAuth()
  const { theme, setTheme } = useThemeStore()
  const { data } = useHousehold()
  const { updateProfile, updateMemberIncome } = useHouseholdMutations()

  const household = data?.household
  const currentMember = data?.members.find((m) => m.user_id === user?.id)

  const [displayName, setDisplayName] = useState('')
  const [avatarColor, setAvatarColor] = useState(AVATAR_COLORS[0]!)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [income, setIncome] = useState('')
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    setError(null)
    setDisplayName(currentMember?.profile.display_name ?? user?.displayName ?? '')
    setAvatarColor(currentMember?.profile.avatar_color ?? AVATAR_COLORS[0]!)
    setAvatarUrl(currentMember?.profile.avatar_url ?? null)
    const inc = currentMember?.monthly_income_cents ?? 0
    setIncome(inc > 0 ? formatMoneyInputLive(String(inc / 100)) : '')
  }, [open, currentMember, user?.displayName])

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Elegí un archivo de imagen (JPG, PNG o WebP).')
      return
    }
    try {
      setError(null)
      const dataUrl = await compressAvatarImage(file)
      setAvatarUrl(dataUrl)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos cargar la foto.')
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!user) return
    if (!displayName.trim()) {
      setError('Ingresá tu nombre y apellido.')
      return
    }
    setError(null)
    try {
      await updateProfile.mutateAsync({
        targetUserId: user.id,
        patch: {
          display_name: displayName.trim(),
          avatar_color: avatarColor,
          avatar_url: avatarUrl,
        },
      })
      if (household) {
        const incomeCents = parseMoneyInput(income || '0')
        if (incomeCents !== null && incomeCents >= 0) {
          await updateMemberIncome.mutateAsync({
            householdId: household.id,
            targetUserId: user.id,
            monthlyIncomeCents: incomeCents,
          })
        }
      }
      toast.success('Perfil actualizado')
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos guardar tu perfil.')
    }
  }

  const saving = updateProfile.isPending || updateMemberIncome.isPending

  return (
    <Sheet open={open} onClose={onClose} title="Mi perfil">
      <form onSubmit={handleSubmit} className="space-y-4 md:space-y-3">
        {/* Foto de perfil / iniciales */}
        <div className="flex flex-col items-center gap-1.5">
          <div className="relative">
            <UserAvatar name={displayName || 'U'} color={avatarColor} avatarUrl={avatarUrl} size="lg" />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              aria-label="Cambiar foto de perfil"
              className="absolute -bottom-1 -right-1 grid size-8 place-items-center rounded-full bg-brand text-brand-foreground shadow-md ring-2 ring-surface transition hover:bg-brand-hover active:scale-95"
            >
              <Camera className="size-4" />
            </button>
          </div>
          <input ref={fileRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
          <div className="flex items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="font-semibold text-brand hover:underline"
            >
              {avatarUrl ? 'Cambiar foto' : 'Subir foto de perfil'}
            </button>
            {avatarUrl && (
              <>
                <span className="text-border">·</span>
                <button
                  type="button"
                  onClick={() => setAvatarUrl(null)}
                  className="inline-flex items-center gap-1 font-semibold text-muted-foreground hover:text-expense"
                >
                  <Trash2 className="size-3.5" /> Quitar
                </button>
              </>
            )}
          </div>
        </div>

        {/* Color de avatar (cuando no hay foto o para badges) */}
        {!avatarUrl && (
          <div>
            <p className="mb-1.5 text-sm font-semibold">Color de avatar</p>
            <div className="flex flex-wrap gap-2">
              {AVATAR_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setAvatarColor(c)}
                  aria-label={`Color ${c}`}
                  className={cn(
                    'size-8 rounded-full transition',
                    avatarColor === c && 'ring-2 ring-foreground ring-offset-2 ring-offset-surface',
                  )}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
        )}

        <Input
          label="Nombre y apellido"
          placeholder="Ej: Ramiro Lacci"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          className="md:h-10"
          required
        />

        <Input label="Correo electrónico" value={user?.email ?? ''} className="md:h-10" disabled />

        <Input
          label={`Ingreso mensual de referencia (${household?.default_currency ?? 'ARS'})`}
          inputMode="decimal"
          placeholder="Ej: 1.500.000"
          hint="Opcional · se usa si dividen gastos de forma proporcional."
          value={income}
          onChange={(e) => setIncome(formatMoneyInputLive(e.target.value))}
          className="md:h-10"
        />

        {/* Apariencia: Claro / Oscuro */}
        <div className="space-y-1.5">
          <p className="text-sm font-semibold">Apariencia</p>
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-surface-muted p-1">
            <button
              type="button"
              onClick={() => setTheme('light')}
              aria-pressed={theme === 'light'}
              className={cn(
                'flex h-9 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition',
                theme === 'light' ? 'bg-surface text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Sun className="size-4" /> Claro
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              aria-pressed={theme === 'dark'}
              className={cn(
                'flex h-9 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition',
                theme === 'dark' ? 'bg-surface text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Moon className="size-4" /> Oscuro
            </button>
          </div>
        </div>

        {error && <p className="rounded-xl bg-expense/10 px-3 py-2 text-xs font-medium text-expense">{error}</p>}

        <div className="space-y-2 pt-1">
          <Button type="submit" block size="lg" disabled={saving} className="md:h-11">
            {saving ? 'Guardando…' : 'Guardar perfil'}
          </Button>
          {!isLocalMode && (
            <Button
              type="button"
              variant="outline"
              block
              className="md:h-10"
              onClick={() => {
                onClose()
                void signOut()
              }}
            >
              <LogOut className="size-4" /> Cerrar sesión
            </Button>
          )}
        </div>
      </form>
    </Sheet>
  )
}
