import type { ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  subtitle?: string
  action?: ReactNode
}

export function PageHeader({ title, subtitle, action }: PageHeaderProps) {
  return (
    <header data-anim="header" className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2.5 pb-5 pt-5 md:pt-10">
      <div>
        {subtitle && <p className="text-sm font-medium text-muted-foreground">{subtitle}</p>}
        <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">{title}</h1>
      </div>
      {action}
    </header>
  )
}
