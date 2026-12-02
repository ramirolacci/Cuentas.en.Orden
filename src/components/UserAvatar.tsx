import { getInitials } from '@/lib/finance'
import { cn } from '@/lib/utils'

interface UserAvatarProps {
  name: string
  color?: string
  avatarUrl?: string | null
  size?: 'xs' | 'sm' | 'md' | 'lg'
  className?: string
}

const SIZES = {
  xs: 'size-5 text-[10px]',
  sm: 'size-8 text-xs',
  md: 'size-10 text-sm',
  lg: 'size-20 text-2xl',
}

/** Avatar de usuario: muestra foto de perfil si existe, o iniciales sobre su color. */
export function UserAvatar({ name, color = '#1d5c63', avatarUrl, size = 'md', className }: UserAvatarProps) {
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className={cn('shrink-0 rounded-full object-cover ring-2 ring-border/60', SIZES[size], className)}
      />
    )
  }

  return (
    <div
      title={name}
      className={cn(
        'grid shrink-0 place-items-center rounded-full font-bold text-white shadow-xs',
        SIZES[size],
        className,
      )}
      style={{ backgroundColor: color }}
    >
      {getInitials(name)}
    </div>
  )
}
