import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Plus, Trash2, Wallet } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Sheet } from '@/components/ui/Sheet'
import { EmptyState } from '@/components/ui/EmptyState'
import { AccountAvatar } from '@/components/AccountAvatar'
import { useAccounts, useArchiveAccount, useHousehold, useSaveAccount, useTransactions } from '@/hooks/useHouseholdData'
import { calculateAccountBalance } from '@/lib/finance'
import { getInstitutionFromIcon, INSTITUTIONS, toBrandIcon, type Institution } from '@/lib/institutions'
import { CURRENCIES, formatMoney, formatMoneyInputLive, parseMoneyInput, type Currency } from '@/lib/money'
import { ACCOUNT_TYPE_LABELS, type Account, type AccountType } from '@/lib/types'
import { cn } from '@/lib/utils'

const COLORS = [
  '#1d5c63', '#009EE3', '#FF5A00', '#EC0000', '#004481',
  '#6C47FF', '#007A3D', '#E6324B', '#f7b538', '#475569',
]

export function AccountsPage() {
  const { data: householdData } = useHousehold()
  const household = householdData?.household
  const members = householdData?.members ?? []
  const { data: accounts = [] } = useAccounts(household?.id)
  const { data: transactions = [] } = useTransactions(household?.id)

  const saveAccount = useSaveAccount(household?.id)
  const archiveAccount = useArchiveAccount(household?.id)

  const [sheetOpen, setSheetOpen] = useState(false)
  const [editing, setEditing] = useState<Account | null>(null)
  const [name, setName] = useState('')
  const [type, setType] = useState<AccountType>('bank')
  const [currency, setCurrency] = useState<Currency>('ARS')
  const [initialBalance, setInitialBalance] = useState('0')
  const [ownerId, setOwnerId] = useState<string>('')
  const [closingDay, setClosingDay] = useState('25')
  const [dueDay, setDueDay] = useState('5')
  const [color, setColor] = useState(COLORS[0]!)
  const [icon, setIcon] = useState<string>('wallet')
  const [error, setError] = useState<string | null>(null)

  const typeOptions = useMemo(
    () => (Object.keys(ACCOUNT_TYPE_LABELS) as AccountType[]).map((t) => ({ value: t, label: ACCOUNT_TYPE_LABELS[t] })),
    [],
  )

  const currencyOptions = useMemo(
    () => CURRENCIES.map((c) => ({ value: c, label: c === 'ARS' ? 'ARS — Pesos' : 'USD — Dólares' })),
    [],
  )

  const ownerOptions = useMemo(
    () => [
      { value: '', label: 'Compartida (ambos)' },
      ...members.map((m) => ({
        value: m.user_id,
        label: `Solo de ${m.profile.display_name}`,
        dotColor: m.profile.avatar_color,
      })),
    ],
    [members],
  )

  const balances = useMemo(() => {
    const map = new Map<string, number>()
    for (const acc of accounts) {
      map.set(acc.id, calculateAccountBalance(acc, transactions))
    }
    return map
  }, [accounts, transactions])

  const totalsByCurrency = useMemo(() => {
    const res: Record<Currency, number> = { ARS: 0, USD: 0 }
    for (const acc of accounts) {
      res[acc.currency] += balances.get(acc.id) ?? 0
    }
    return res
  }, [accounts, balances])

  const openCreate = () => {
    setEditing(null)
    setName('')
    setType('bank')
    setCurrency('ARS')
    setInitialBalance('0')
    setOwnerId('')
    setClosingDay('25')
    setDueDay('5')
    setColor(COLORS[0]!)
    setIcon('wallet')
    setError(null)
    setSheetOpen(true)
  }

  const openEdit = (acc: Account) => {
    setEditing(acc)
    setName(acc.name)
    setType(acc.type)
    setCurrency(acc.currency)
    const raw = (acc.initial_balance_cents / 100)
      .toFixed(acc.initial_balance_cents % 100 === 0 ? 0 : 2)
      .replace('.', ',')
    setInitialBalance(formatMoneyInputLive(raw, { allowNegative: true }))
    setOwnerId(acc.owner_id ?? '')
    setClosingDay(String(acc.closing_day ?? 25))
    setDueDay(String(acc.due_day ?? 5))
    setColor(acc.color)
    setIcon(acc.icon || 'wallet')
    setError(null)
    setSheetOpen(true)
  }

  const handleSelectInstitution = (inst: Institution) => {
    const brandIcon = toBrandIcon(inst.id)
    if (icon === brandIcon) {
      setIcon('wallet')
      return
    }
    setIcon(brandIcon)
    setColor(inst.color)
    setType(inst.defaultType)
    if (!editing || !name.trim() || INSTITUTIONS.some((i) => i.name === name)) {
      setName(inst.name)
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!name.trim()) {
      setError('Ingresá un nombre para la cuenta.')
      return
    }
    const initialCents = parseMoneyInput(initialBalance || '0')
    if (initialCents === null) {
      setError('Saldo inicial inválido.')
      return
    }
    const parsedClosing = type === 'credit_card' ? Math.min(31, Math.max(1, Number(closingDay) || 25)) : null
    const parsedDue = type === 'credit_card' ? Math.min(31, Math.max(1, Number(dueDay) || 5)) : null
    try {
      await saveAccount.mutateAsync({
        id: editing?.id,
        name,
        type,
        currency,
        owner_id: ownerId || null,
        initial_balance_cents: initialCents,
        closing_day: parsedClosing,
        due_day: parsedDue,
        color,
        icon,
      })
      setSheetOpen(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos guardar la cuenta.')
    }
  }

  const handleArchive = async () => {
    if (!editing) return
    await archiveAccount.mutateAsync(editing.id)
    setSheetOpen(false)
  }

  return (
    <div className="space-y-4 animate-fade-up">
      <div className="pt-4 md:hidden">
        <Link to="/mas" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
          <ArrowLeft className="size-4" /> Más
        </Link>
      </div>

      <PageHeader
        title="Cuentas"
        subtitle="Banco, efectivo, billeteras y tarjetas"
        action={
          <Button size="sm" onClick={openCreate}>
            <Plus className="size-4" /> Nueva
          </Button>
        }
      />

      {/* Totales */}
      {accounts.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          {CURRENCIES.map((cur) => (
            <Card key={cur}>
              <p className="text-xs font-semibold text-muted-foreground">Total en {cur}</p>
              <p className="tabular mt-1 text-xl font-extrabold">
                {formatMoney(totalsByCurrency[cur], cur, { compact: true })}
              </p>
            </Card>
          ))}
        </div>
      )}

      {/* Listado */}
      {accounts.length > 0 ? (
        <Card className="divide-y divide-border p-2">
          {accounts.map((acc) => {
            const bal = balances.get(acc.id) ?? 0
            const owner = acc.owner_id ? members.find((m) => m.user_id === acc.owner_id)?.profile.display_name : null
            return (
              <button
                key={acc.id}
                type="button"
                onClick={() => openEdit(acc)}
                className="flex w-full items-center gap-3 rounded-xl p-3 text-left transition hover:bg-surface-muted"
              >
                <AccountAvatar icon={acc.icon} color={acc.color} type={acc.type} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{acc.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {ACCOUNT_TYPE_LABELS[acc.type]} · {owner ? `De ${owner}` : 'Compartida'}
                  </p>
                </div>
                <p className={cn('tabular font-bold', bal < 0 && 'text-expense')}>
                  {formatMoney(bal, acc.currency, { compact: true })}
                </p>
              </button>
            )
          })}
        </Card>
      ) : (
        <EmptyState
          icon={Wallet}
          title="Todavía no tenés cuentas"
          description="Agregá tu banco, billetera virtual o efectivo para seguir tus saldos reales."
          action={
            <Button onClick={openCreate}>
              <Plus className="size-4" /> Crear cuenta
            </Button>
          }
        />
      )}

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editing ? 'Editar cuenta' : 'Nueva cuenta'}
        panelClassName="md:overflow-visible"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Selector rápido de banco o billetera */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-semibold">Banco o billetera (opcional)</p>
              {getInstitutionFromIcon(icon) && (
                <button
                  type="button"
                  onClick={() => setIcon('wallet')}
                  className="text-xs font-semibold text-muted-foreground hover:text-foreground"
                >
                  Quitar logo
                </button>
              )}
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {INSTITUTIONS.map((inst) => {
                const selected = icon === toBrandIcon(inst.id)
                return (
                  <button
                    key={inst.id}
                    type="button"
                    onClick={() => handleSelectInstitution(inst)}
                    className={cn(
                      'flex shrink-0 flex-col items-center gap-1 rounded-2xl border-2 px-2.5 py-2 transition active:scale-95',
                      selected ? 'border-brand bg-brand-soft/50' : 'border-transparent bg-background/60 hover:bg-surface-muted',
                    )}
                  >
                    <AccountAvatar icon={toBrandIcon(inst.id)} color={inst.color} type={inst.defaultType} size="sm" />
                    <span className="max-w-16 truncate text-[10px] font-semibold">{inst.name}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <Input label="Nombre" placeholder="Ej: Mercado Pago, Galicia, Efectivo" value={name} onChange={(e) => setName(e.target.value)} required />

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Tipo"
              required
              value={type}
              onChange={(v) => setType(v as AccountType)}
              options={typeOptions}
            />
            <Select
              label="Moneda"
              required
              value={currency}
              onChange={(v) => setCurrency(v as Currency)}
              options={currencyOptions}
            />
          </div>

          {type === 'credit_card' && (
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-brand/30 bg-brand-soft/30 p-3">
              <Input
                label="Día de cierre"
                type="number"
                inputMode="numeric"
                min={1}
                max={31}
                value={closingDay}
                onChange={(e) => setClosingDay(e.target.value)}
                required
              />
              <Input
                label="Día de vencimiento"
                type="number"
                inputMode="numeric"
                min={1}
                max={31}
                value={dueDay}
                onChange={(e) => setDueDay(e.target.value)}
                required
              />
            </div>
          )}

          <Input
            label="Saldo inicial"
            inputMode="decimal"
            placeholder="Ej: 150.000"
            hint="Con cuánto arrancás esta cuenta hoy (puede ser 0)."
            value={initialBalance}
            onChange={(e) => setInitialBalance(formatMoneyInputLive(e.target.value, { allowNegative: true }))}
          />

          <Select label="Titular" required value={ownerId} onChange={setOwnerId} options={ownerOptions} />

          <div>
            <p className="mb-2 text-sm font-semibold">Color</p>
            <div className="flex flex-wrap gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  aria-label={`Color ${c}`}
                  className={cn('size-9 rounded-full transition', color === c && 'ring-2 ring-foreground ring-offset-2 ring-offset-surface')}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          {error && <p className="rounded-xl bg-expense/10 px-3 py-2 text-xs font-medium text-expense">{error}</p>}

          <div className="flex gap-2 pt-1">
            {editing && accounts.length > 1 && (
              <Button
                type="button"
                variant="outline"
                size="lg"
                aria-label="Eliminar cuenta"
                onClick={handleArchive}
                disabled={archiveAccount.isPending}
              >
                <Trash2 className="size-5" />
              </Button>
            )}
            <Button type="submit" block size="lg" disabled={saveAccount.isPending}>
              {saveAccount.isPending ? 'Guardando…' : 'Guardar cuenta'}
            </Button>
          </div>
        </form>
      </Sheet>
    </div>
  )
}
