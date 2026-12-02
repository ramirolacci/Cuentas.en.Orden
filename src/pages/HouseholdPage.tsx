import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Check, Cloud, CloudOff, Copy, LogOut, UserPlus } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useAuth } from '@/lib/auth'
import { useHousehold, useHouseholdMutations } from '@/hooks/useHouseholdData'
import { getInitials } from '@/lib/finance'
import { formatMoney, formatMoneyInputLive, parseMoneyInput } from '@/lib/money'
import { SPLIT_MODE_LABELS, type SplitMode } from '@/lib/types'

export function HouseholdPage() {
  const { user, isLocalMode, signOut } = useAuth()
  const { data } = useHousehold()
  const { update, updateMemberName, updateMemberIncome, createInvite } = useHouseholdMutations()

  const household = data?.household
  const members = data?.members ?? []

  const [name, setName] = useState(household?.name ?? '')
  const [splitMode, setSplitMode] = useState<SplitMode>(household?.default_split_mode ?? 'equal')
  const [savedMsg, setSavedMsg] = useState(false)
  const [inviteCode, setInviteCode] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null)
  const [memberNameDraft, setMemberNameDraft] = useState('')
  const [memberIncomeDraft, setMemberIncomeDraft] = useState('')

  if (!household) return null

  const handleSaveHousehold = async (e: FormEvent) => {
    e.preventDefault()
    await update.mutateAsync({ id: household.id, patch: { name: name.trim() || household.name, default_split_mode: splitMode } })
    setSavedMsg(true)
    setTimeout(() => setSavedMsg(false), 2000)
  }

  const handleGenerateInvite = async () => {
    const inv = await createInvite.mutateAsync(household.id)
    setInviteCode(inv.code)
    setCopied(false)
  }

  const handleCopy = async () => {
    if (!inviteCode) return
    await navigator.clipboard.writeText(inviteCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleSaveMember = async (targetUserId: string) => {
    if (memberNameDraft.trim()) {
      await updateMemberName.mutateAsync({ targetUserId, displayName: memberNameDraft })
    }
    const incomeCents = parseMoneyInput(memberIncomeDraft || '0')
    if (incomeCents !== null && incomeCents >= 0) {
      await updateMemberIncome.mutateAsync({
        householdId: household.id,
        targetUserId,
        monthlyIncomeCents: incomeCents,
      })
    }
    setEditingMemberId(null)
  }

  return (
    <div className="space-y-4 animate-fade-up">
      <div className="pt-4 md:hidden">
        <Link to="/mas" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
          <ArrowLeft className="size-4" /> Más
        </Link>
      </div>

      <PageHeader title="Hogar y pareja" subtitle="Integrantes, invitación y preferencias" />

      {/* Estado de sincronización */}
      <Card className="flex items-start gap-3">
        <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
          {isLocalMode ? <CloudOff className="size-5" /> : <Cloud className="size-5" />}
        </div>
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-bold">{isLocalMode ? 'Modo local (solo este navegador)' : 'Sincronizado en tiempo real'}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {isLocalMode
              ? 'Tus datos se guardan en este dispositivo. Cuando configures .env.local con tu proyecto Supabase, vos y tu pareja van a sincronizar en vivo desde ambos celulares.'
              : `Conectado como ${user?.email}. Los cambios se reflejan al instante en el dispositivo de tu pareja.`}
          </p>
        </div>
      </Card>

      {/* Datos del hogar */}
      <Card>
        <CardHeader title="Configuración del hogar" />
        <form onSubmit={handleSaveHousehold} className="space-y-4">
          <Input label="Nombre del hogar" value={name} onChange={(e) => setName(e.target.value)} />

          <div className="space-y-1.5">
            <label htmlFor="hh-split" className="text-sm font-semibold">División por defecto</label>
            <select
              id="hh-split"
              value={splitMode}
              onChange={(e) => setSplitMode(e.target.value as SplitMode)}
              className="h-12 w-full rounded-xl border border-border bg-surface px-3 text-sm font-medium focus:border-brand focus:outline-none"
            >
              {(['equal', 'proportional', 'personal'] as const).map((m) => (
                <option key={m} value={m}>
                  {SPLIT_MODE_LABELS[m]}
                </option>
              ))}
            </select>
          </div>

          <Button type="submit" disabled={update.isPending}>
            {savedMsg ? '¡Guardado!' : update.isPending ? 'Guardando…' : 'Guardar cambios'}
          </Button>
        </form>
      </Card>

      {/* Integrantes */}
      <Card>
        <CardHeader title={`Integrantes (${members.length})`} />
        <ul className="divide-y divide-border">
          {members.map((m) => {
            const canEdit = isLocalMode || m.user_id === user?.id
            const isEditing = editingMemberId === m.user_id
            return (
              <li key={m.user_id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <div
                  className="grid size-10 shrink-0 place-items-center rounded-full text-sm font-bold text-white"
                  style={{ backgroundColor: m.profile.avatar_color }}
                >
                  {getInitials(m.profile.display_name)}
                </div>
                <div className="min-w-0 flex-1">
                  {isEditing ? (
                    <div className="space-y-2">
                      <input
                        value={memberNameDraft}
                        onChange={(e) => setMemberNameDraft(e.target.value)}
                        placeholder="Nombre"
                        className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-sm"
                        autoFocus
                      />
                      <div className="flex gap-2">
                        <input
                          value={memberIncomeDraft}
                          onChange={(e) => setMemberIncomeDraft(formatMoneyInputLive(e.target.value))}
                          inputMode="decimal"
                          placeholder="Ingreso mensual ref. (ej: 1.200.000)"
                          className="h-9 flex-1 rounded-lg border border-border bg-background px-2.5 text-sm"
                        />
                        <Button size="sm" onClick={() => handleSaveMember(m.user_id)}>
                          OK
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="truncate font-semibold">{m.profile.display_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {m.role === 'owner' ? 'Administrador' : 'Integrante'}
                        {m.monthly_income_cents > 0 && (
                          <> · Ingreso ref.: <span className="tabular font-semibold">{formatMoney(m.monthly_income_cents, household.default_currency, { compact: true })}</span></>
                        )}
                      </p>
                    </>
                  )}
                </div>
                {canEdit && !isEditing && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setEditingMemberId(m.user_id)
                      setMemberNameDraft(m.profile.display_name)
                      setMemberIncomeDraft(
                        m.monthly_income_cents > 0 ? formatMoneyInputLive(String(m.monthly_income_cents / 100)) : '',
                      )
                    }}
                  >
                    Editar
                  </Button>
                )}
              </li>
            )
          })}
        </ul>
      </Card>

      {/* Invitar pareja */}
      <Card>
        <CardHeader title="Invitar a tu pareja" />
        <p className="text-sm text-muted-foreground">
          Generá un código de 8 caracteres válido por 7 días para que tu pareja se una a este hogar.
        </p>

        {inviteCode ? (
          <div className="mt-4 flex items-center gap-2 rounded-2xl border border-brand/40 bg-brand-soft/40 p-3">
            <code className="flex-1 text-center font-mono text-2xl font-extrabold tracking-widest text-brand">
              {inviteCode}
            </code>
            <Button size="sm" onClick={handleCopy}>
              {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
              {copied ? 'Copiado' : 'Copiar'}
            </Button>
          </div>
        ) : (
          <Button className="mt-4" variant="secondary" onClick={handleGenerateInvite} disabled={createInvite.isPending}>
            <UserPlus className="size-4" /> Generar código de invitación
          </Button>
        )}
      </Card>

      {!isLocalMode && (
        <Button variant="outline" block onClick={signOut}>
          <LogOut className="size-4" /> Cerrar sesión
        </Button>
      )}
    </div>
  )
}
