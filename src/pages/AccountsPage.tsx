import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Archive, ArrowLeft, Plus, Wallet } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Sheet } from '@/components/ui/Sheet'
import { EmptyState } from '@/components/ui/EmptyState'
import { useAccounts, useArchiveAccount, useHousehold, useSaveAccount, useTransactions } from '@/hooks/useHouseholdData'
import { calculateAccountBalance } from '@/lib/finance'
import { CURRENCIES, formatMoney, formatMoneyInputLive, parseMoneyInput, type Currency } from '@/lib/money'
import { ACCOUNT_TYPE_LABELS, type Account, type AccountType } from '@/lib/types'
import { cn } from '@/lib/utils'

const COLORS = ['#0f766e', '#2563eb', '#16a34a', '#ea580c', '#7c3aed', '#db2777', '#475569', '#ca8a04']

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
  const [error, setError] = useState<string | null>(null)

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
    setError(null)
    setSheetOpen(true)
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
        icon: 'wallet',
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
                <div
                  className="grid size-11 shrink-0 place-items-center rounded-2xl text-white"
                  style={{ backgroundColor: acc.color }}
                >
                  <Wallet className="size-5" />
                </div>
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

      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title={editing ? 'Editar cuenta' : 'Nueva cuenta'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="Nombre" placeholder="Ej: Mercado Pago, Galicia, Efectivo" value={name} onChange={(e) => setName(e.target.value)} required />

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="acc-type" className="text-sm font-semibold">Tipo</label>
              <select
                id="acc-type"
                value={type}
                onChange={(e) => setType(e.target.value as AccountType)}
                className="h-12 w-full rounded-xl border border-border bg-surface px-3 text-sm font-medium focus:border-brand focus:outline-none"
              >
                {(Object.keys(ACCOUNT_TYPE_LABELS) as AccountType[]).map((t) => (
                  <option key={t} value={t}>
                    {ACCOUNT_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="acc-cur" className="text-sm font-semibold">Moneda</label>
              <select
                id="acc-cur"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as Currency)}
                className="h-12 w-full rounded-xl border border-border bg-surface px-3 text-sm font-medium focus:border-brand focus:outline-none"
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          {type === 'credit_card' && (
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-brand/30 bg-brand-soft/30 p-3">
              <Input
                label="Día de cierre"
                type="number"
                min={1}
                max={31}
                value={closingDay}
                onChange={(e) => setClosingDay(e.target.value)}
              />
              <Input
                label="Día de vencimiento"
                type="number"
                min={1}
                max={31}
                value={dueDay}
                onChange={(e) => setDueDay(e.target.value)}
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

          <div className="space-y-1.5">
            <label htmlFor="acc-owner" className="text-sm font-semibold">Titular</label>
            <select
              id="acc-owner"
              value={ownerId}
              onChange={(e) => setOwnerId(e.target.value)}
              className="h-12 w-full rounded-xl border border-border bg-surface px-3 text-sm font-medium focus:border-brand focus:outline-none"
            >
              <option value="">Compartida (ambos)</option>
              {members.map((m) => (
                <option key={m.user_id} value={m.user_id}>
                  Solo de {m.profile.display_name}
                </option>
              ))}
            </select>
          </div>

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
              <Button type="button" variant="outline" size="lg" onClick={handleArchive} disabled={archiveAccount.isPending}>
                <Archive className="size-4" />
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
