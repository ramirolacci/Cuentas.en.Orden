-- =====================================================================
-- Cuentas en Orden — Fase 2: Gastos fijos y tarjetas en cuotas
-- =====================================================================

-- ---------- Reglas de gastos / ingresos recurrentes ------------------
create table public.recurring_rules (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  name         text not null,
  type         public.transaction_type not null check (type in ('expense', 'income')),
  amount_cents bigint not null check (amount_cents > 0),
  currency     public.currency_code not null default 'ARS',
  account_id   uuid not null references public.accounts (id),
  category_id  uuid references public.categories (id) on delete set null,
  day_of_month smallint not null check (day_of_month between 1 and 31),
  paid_by      uuid not null references auth.users (id),
  split_mode   public.split_mode not null default 'equal',
  note         text,
  active       boolean not null default true,
  created_at   timestamptz not null default now()
);

create index recurring_rules_household_idx on public.recurring_rules (household_id);
create index recurring_rules_account_idx   on public.recurring_rules (account_id);
create index recurring_rules_category_idx  on public.recurring_rules (category_id);
create index recurring_rules_paid_by_idx   on public.recurring_rules (paid_by);

alter table public.recurring_rules enable row level security;

create policy "recurring_rules_all" on public.recurring_rules
  for all to authenticated
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

-- ---------- Vínculo en transactions para fijos y cuotas --------------
alter table public.transactions
  add column recurring_rule_id    uuid references public.recurring_rules (id) on delete set null,
  add column recurring_period     text check (recurring_period ~ '^\d{4}-\d{2}$'),
  add column installment_group_id uuid,
  add column installment_number   smallint check (installment_number >= 1),
  add column installment_total    smallint check (installment_total >= 1);

alter table public.transactions
  add constraint installment_fields_consistent check (
    (installment_group_id is null and installment_number is null and installment_total is null)
    or (installment_group_id is not null and installment_number is not null and installment_total is not null and installment_number <= installment_total)
  );

create unique index transactions_recurring_unique_idx
  on public.transactions (recurring_rule_id, recurring_period)
  where recurring_rule_id is not null;

create index transactions_installment_group_idx
  on public.transactions (installment_group_id)
  where installment_group_id is not null;

-- ---------- Realtime -------------------------------------------------
alter publication supabase_realtime add table public.recurring_rules;
