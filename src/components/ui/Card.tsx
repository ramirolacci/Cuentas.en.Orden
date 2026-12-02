import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-anim="reveal"
      className={cn('rounded-2xl border border-border bg-surface p-4 shadow-card transition-shadow duration-300', className)}
      {...props}
    />
  )
}

export function CardHeader({
  title,
  action,
  className,
}: {
  title: string
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('mb-3 flex items-center justify-between', className)}>
      <h2 className="text-[15px] font-bold">{title}</h2>
      {action}
    </div>
  )
}
