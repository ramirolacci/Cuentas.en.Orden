import type { ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  subtitle?: string
  action?: ReactNode
}

export function PageHeader({ title, subtitle, action }: PageHeaderProps) {
  return (
    <header data-anim="header" className="flex items-end justify-between gap-4 pb-5 pt-6 md:pt-10">
      <div>
        {subtitle && <p className="text-sm font-medium text-muted-foreground">{subtitle}</p>}
        <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">{title}</h1>
      </div>
      {action}
    </header>
  )
}
