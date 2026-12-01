import { getCategoryIcon } from '@/lib/categories'
import { cn } from '@/lib/utils'

interface CategoryIconProps {
  icon: string
  color: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const sizes = {
  sm: 'size-9 rounded-xl [&_svg]:size-4',
  md: 'size-11 rounded-2xl [&_svg]:size-5',
  lg: 'size-14 rounded-2xl [&_svg]:size-6',
}

/** Ícono de categoría sobre un fondo con su color al 15%. */
export function CategoryIcon({ icon, color, size = 'md', className }: CategoryIconProps) {
  const Icon = getCategoryIcon(icon)
  return (
    <div className={cn('grid shrink-0 place-items-center', sizes[size], className)} style={{ backgroundColor: `${color}26`, color }}>
      <Icon strokeWidth={2} />
    </div>
  )
}
