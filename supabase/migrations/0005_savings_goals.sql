-- =====================================================================
-- Cuentas en Orden — Fase 4: Metas de ahorro (ARS / USD)
-- =====================================================================

create table public.savings_goals (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references public.households (id) on delete cascade,
  name          text not null,
  target_cents  bigint not null check (target_cents > 0),
  current_cents bigint not null default 0 check (current_cents >= 0),
  currency      public.currency_code not null default 'USD',
  target_date   date,
  icon          text not null default 'piggy',
  color         text not null default '#0f766e',
  archived      boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index savings_goals_household_idx on public.savings_goals (household_id);

create trigger savings_goals_touch before update on public.savings_goals
  for each row execute function public.touch_updated_at();

alter table public.savings_goals enable row level security;

create policy "savings_goals_all" on public.savings_goals
  for all to authenticated
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

alter publication supabase_realtime add table public.savings_goals;
