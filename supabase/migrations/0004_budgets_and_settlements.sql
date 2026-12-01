-- =====================================================================
-- Cuentas en Orden — Fase 3: Presupuestos y compensaciones en pareja
-- =====================================================================

-- ---------- Presupuestos mensuales por categoría ---------------------
create table public.budgets (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  category_id  uuid not null references public.categories (id) on delete cascade,
  amount_cents bigint not null check (amount_cents > 0),
  currency     public.currency_code not null default 'ARS',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (household_id, category_id, currency)
);

create index budgets_household_idx on public.budgets (household_id);
create index budgets_category_idx  on public.budgets (category_id);

create trigger budgets_touch before update on public.budgets
  for each row execute function public.touch_updated_at();

alter table public.budgets enable row level security;

create policy "budgets_all" on public.budgets
  for all to authenticated
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

-- ---------- Compensaciones ("Saldar" entre la pareja) ----------------
create table public.settlements (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  from_user_id uuid not null references auth.users (id),
  to_user_id   uuid not null references auth.users (id),
  amount_cents bigint not null check (amount_cents > 0),
  currency     public.currency_code not null default 'ARS',
  period       text not null check (period ~ '^\d{4}-\d{2}$'),
  settled_on   date not null default current_date,
  note         text,
  created_by   uuid not null references auth.users (id) default auth.uid(),
  created_at   timestamptz not null default now(),
  constraint settlement_different_users check (from_user_id <> to_user_id)
);

create index settlements_household_period_idx on public.settlements (household_id, period);
create index settlements_from_user_idx        on public.settlements (from_user_id);
create index settlements_to_user_idx          on public.settlements (to_user_id);

alter table public.settlements enable row level security;

create policy "settlements_all" on public.settlements
  for all to authenticated
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

-- ---------- Realtime -------------------------------------------------
alter publication supabase_realtime add table public.budgets, public.settlements;
