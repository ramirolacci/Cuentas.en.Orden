import { ArrowLeftRight } from 'lucide-react'
import { CategoryIcon } from '@/components/CategoryIcon'
import { Amount } from '@/components/ui/Amount'
import { getInitials } from '@/lib/finance'
import type { Account, Category, HouseholdMember, Transaction } from '@/lib/types'

interface Props {
  tx: Transaction
  category?: Category
  account?: Account
  toAccount?: Account
  member?: HouseholdMember
  onClick: () => void
}

export function TransactionRow({ tx, category, account, toAccount, member, onClick }: Props) {
  const isTransfer = tx.type === 'transfer'
  const title = tx.note || (isTransfer ? 'Transferencia' : category?.name ?? 'Sin categoría')
  const subtitle = isTransfer
    ? `${account?.name ?? 'Cuenta'} → ${toAccount?.name ?? 'Destino'}`
    : [category?.name, account?.name].filter(Boolean).join(' · ')

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-xl px-1 py-3 text-left transition-colors hover:bg-surface-muted/70 active:scale-[0.99]"
    >
      {isTransfer ? (
        <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-info/15 text-info">
          <ArrowLeftRight className="size-5" />
        </div>
      ) : (
        <CategoryIcon icon={category?.icon ?? 'sparkles'} color={category?.color ?? '#6b7280'} />
      )}

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="truncate text-[15px] font-semibold">{title}</p>
          {tx.installment_number && tx.installment_total && (
            <span className="shrink-0 rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-bold text-brand">
              {tx.installment_number}/{tx.installment_total}
            </span>
          )}
          {tx.recurring_rule_id && (
            <span className="shrink-0 rounded-full bg-surface-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
              Fijo
            </span>
          )}
        </div>
        <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
      </div>

      <div className="flex flex-col items-end gap-1">
        <Amount
          cents={tx.amount_cents}
          currency={tx.currency}
          tone={tx.type === 'income' ? 'income' : tx.type === 'expense' ? 'expense' : 'neutral'}
        />
        {member && (
          <span
            title={member.profile.display_name}
            className="grid size-5 place-items-center rounded-full text-[10px] font-bold text-white"
            style={{ backgroundColor: member.profile.avatar_color }}
          >
            {getInitials(member.profile.display_name)}
          </span>
        )}
      </div>
    </button>
  )
}
