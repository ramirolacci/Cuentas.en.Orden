import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Plus, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Sheet } from '@/components/ui/Sheet'
import { CategoryIcon } from '@/components/CategoryIcon'
import { useArchiveCategory, useCategories, useHousehold, useSaveCategory } from '@/hooks/useHouseholdData'
import { CATEGORY_ICONS, type BudgetGroup, type CategoryKind } from '@/lib/categories'
import type { Category } from '@/lib/types'
import { cn } from '@/lib/utils'

const COLORS = [
  '#0f766e', '#16a34a', '#ca8a04', '#2563eb', '#475569',
  '#dc2626', '#7c3aed', '#ea580c', '#db2777', '#0891b2',
]
const ICON_KEYS = Object.keys(CATEGORY_ICONS)

export function CategoriesPage() {
  const { data: householdData } = useHousehold()
  const household = householdData?.household
  const { data: categories = [] } = useCategories(household?.id)

  const saveCategory = useSaveCategory(household?.id)
  const archiveCategory = useArchiveCategory(household?.id)

  const [tab, setTab] = useState<CategoryKind>('expense')
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [name, setName] = useState('')
  const [icon, setIcon] = useState('sparkles')
  const [color, setColor] = useState(COLORS[0]!)
  const [budgetGroup, setBudgetGroup] = useState<BudgetGroup>('needs')

  const list = categories.filter((c) => c.kind === tab)

  const openCreate = () => {
    setEditing(null)
    setName('')
    setIcon('sparkles')
    setColor(COLORS[0]!)
    setBudgetGroup('needs')
    setSheetOpen(true)
  }

  const openEdit = (cat: Category) => {
    setEditing(cat)
    setName(cat.name)
    setIcon(cat.icon)
    setColor(cat.color)
    setBudgetGroup(cat.budget_group ?? 'needs')
    setSheetOpen(true)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    await saveCategory.mutateAsync({
      id: editing?.id,
      name,
      kind: editing?.kind ?? tab,
      icon,
      color,
      budget_group: (editing?.kind ?? tab) === 'expense' ? budgetGroup : null,
    })
    setSheetOpen(false)
  }

  const handleArchive = async () => {
    if (!editing) return
    await archiveCategory.mutateAsync(editing.id)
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
        title="Categorías"
        subtitle="Personalizá íconos y colores"
        action={
          <Button size="sm" onClick={openCreate}>
            <Plus className="size-4" /> Nueva
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-1 rounded-xl bg-surface-muted p-1">
        {(['expense', 'income'] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={cn(
              'h-9 rounded-lg text-sm font-semibold transition-all',
              tab === k ? 'bg-surface text-foreground shadow-sm' : 'text-muted-foreground',
            )}
          >
            {k === 'expense' ? 'Gastos' : 'Ingresos'}
          </button>
        ))}
      </div>

      <Card className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-3">
        {list.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => openEdit(cat)}
            className="flex items-center gap-2.5 rounded-2xl border border-border bg-background/60 p-2.5 text-left transition hover:border-brand/50"
          >
            <CategoryIcon icon={cat.icon} color={cat.color} size="sm" />
            <span className="truncate text-sm font-semibold">{cat.name}</span>
          </button>
        ))}
      </Card>

      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title={editing ? 'Editar categoría' : 'Nueva categoría'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="Nombre" placeholder="Ej: Gimnasio, Farmacia…" value={name} onChange={(e) => setName(e.target.value)} required />

          {(editing?.kind ?? tab) === 'expense' && (
            <div className="space-y-1.5">
              <label htmlFor="cat-group" className="text-sm font-semibold">Grupo (regla 50/30/20)</label>
              <select
                id="cat-group"
                value={budgetGroup}
                onChange={(e) => setBudgetGroup(e.target.value as BudgetGroup)}
                className="h-12 w-full rounded-xl border border-border bg-surface px-3 text-sm font-medium focus:border-brand focus:outline-none"
              >
                <option value="needs">Necesidades (50%)</option>
                <option value="wants">Deseos (30%)</option>
                <option value="savings">Ahorro (20%)</option>
              </select>
            </div>
          )}

          <div>
            <p className="mb-2 text-sm font-semibold">Color</p>
            <div className="flex flex-wrap gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={cn('size-8 rounded-full transition', color === c && 'ring-2 ring-foreground ring-offset-2 ring-offset-surface')}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-semibold">Ícono</p>
            <div className="grid max-h-40 grid-cols-6 gap-2 overflow-y-auto pr-1">
              {ICON_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setIcon(key)}
                  className={cn(
                    'grid place-items-center rounded-xl border-2 p-1.5 transition',
                    icon === key ? 'border-brand bg-brand-soft/40' : 'border-transparent hover:bg-surface-muted',
                  )}
                >
                  <CategoryIcon icon={key} color={color} size="sm" />
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            {editing && (
              <Button
                type="button"
                variant="outline"
                size="lg"
                aria-label="Eliminar categoría"
                onClick={handleArchive}
                disabled={archiveCategory.isPending}
              >
                <Trash2 className="size-5" />
              </Button>
            )}
            <Button type="submit" block size="lg" disabled={saveCategory.isPending}>
              {saveCategory.isPending ? 'Guardando…' : 'Guardar categoría'}
            </Button>
          </div>
        </form>
      </Sheet>
    </div>
  )
}
