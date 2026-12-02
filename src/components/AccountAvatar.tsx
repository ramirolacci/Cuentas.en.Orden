import { Banknote, CreditCard, Landmark, PiggyBank, TrendingUp, Wallet } from 'lucide-react'
import { getInstitutionFromIcon } from '@/lib/institutions'
import type { AccountType } from '@/lib/types'
import { cn } from '@/lib/utils'

interface AccountAvatarProps {
  icon?: string | null
  color: string
  type: AccountType
  size?: 'sm' | 'md'
  className?: string
}

/**
 * Muestra el badge/monograma oficial del banco o billetera si la cuenta tiene entidad asociada,
 * o el ícono correspondiente al tipo de cuenta sobre su color.
 */
export function AccountAvatar({ icon, color, type, size = 'md', className }: AccountAvatarProps) {
  const inst = getInstitutionFromIcon(icon)
  const boxSize = size === 'sm' ? 'size-7 rounded-lg' : 'size-11 rounded-2xl'

  if (inst) {
    const isLong = inst.badge.length >= 4
    const textSize =
      size === 'sm'
        ? isLong
          ? 'text-[8px]'
          : 'text-[10px]'
        : isLong
          ? 'text-[11px]'
          : inst.badge.length === 3
            ? 'text-xs'
            : 'text-sm'

    return (
      <div
        className={cn('grid shrink-0 place-items-center font-extrabold tracking-tight text-white shadow-xs', boxSize, textSize, className)}
        style={{ backgroundColor: color || inst.color }}
      >
        {inst.id === 'efectivo' ? (
          <Banknote className={size === 'sm' ? 'size-4' : 'size-5'} />
        ) : (
          inst.badge
        )}
      </div>
    )
  }

  const FallbackIcon =
    type === 'cash'
      ? Banknote
      : type === 'bank'
        ? Landmark
        : type === 'credit_card'
          ? CreditCard
          : type === 'savings'
            ? PiggyBank
            : type === 'investment'
              ? TrendingUp
              : Wallet

  return (
    <div
      className={cn('grid shrink-0 place-items-center text-white shadow-xs', boxSize, className)}
      style={{ backgroundColor: color }}
    >
      <FallbackIcon className={size === 'sm' ? 'size-3.5' : 'size-5'} />
    </div>
  )
}
