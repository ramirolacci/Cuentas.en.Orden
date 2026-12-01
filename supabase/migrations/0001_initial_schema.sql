-- =====================================================================
-- Cuentas en Orden — Esquema inicial (Fase 1)
--
-- Principios:
--  * Montos en CENTAVOS (bigint). Nunca float.
--  * Todo pertenece a un "hogar" (household). Row Level Security
--    garantiza que cada usuario solo ve los datos de sus hogares.
--  * Políticas RLS endurecidas: `to authenticated`, `(select auth.uid())`,
--    `with check` en todos los UPDATE, y `search_path = ''` en funciones.
-- =====================================================================

create extension if not exists "pgcrypto" with schema extensions;

-- ---------- Tipos ----------------------------------------------------
create type public.currency_code    as enum ('ARS', 'USD');
create type public.member_role      as enum ('owner', 'member');
create type public.account_type     as enum ('cash', 'bank', 'wallet', 'credit_card', 'savings', 'investment');
create type public.category_kind    as enum ('expense', 'income');
create type public.budget_group     as enum ('needs', 'wants', 'savings');
create type public.transaction_type as enum ('expense', 'income', 'transfer');
create type public.split_mode       as enum ('equal', 'proportional', 'custom', 'personal');

-- ---------- Perfiles (1:1 con auth.users) ----------------------------
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  avatar_color text not null default '#0f766e',
  created_at   timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Hogares ---------------------------------------------------
create table public.households (
  id                 uuid primary key default gen_random_uuid(),
  name               text not null default 'Nuestro hogar',
  default_currency   public.currency_code not null default 'ARS',
  default_split_mode public.split_mode not null default 'equal',
  created_by         uuid not null references auth.users (id),
  created_at         timestamptz not null default now()
);

create table public.household_members (
  household_id         uuid not null references public.households (id) on delete cascade,
  user_id              uuid not null references auth.users (id) on delete cascade,
  role                 public.member_role not null default 'member',
  monthly_income_cents bigint not null default 0 check (monthly_income_cents >= 0),
  joined_at            timestamptz not null default now(),
  primary key (household_id, user_id)
);

create index household_members_user_idx on public.household_members (user_id);

create table public.household_invites (
  code         text primary key default upper(substr(encode(extensions.gen_random_bytes(6), 'hex'), 1, 8)),
  household_id uuid not null references public.households (id) on delete cascade,
  created_by   uuid not null references auth.users (id),
  expires_at   timestamptz not null default now() + interval '7 days',
  used_by      uuid references auth.users (id),
  used_at      timestamptz
);

create index household_invites_household_idx on public.household_invites (household_id);

-- Helper de seguridad: ¿el usuario actual pertenece al hogar?
create or replace function public.is_household_member(hid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.household_members
    where household_id = hid and user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_household_member(uuid) from public;
grant execute on function public.is_household_member(uuid) to authenticated;

-- ---------- Cuentas ---------------------------------------------------
create table public.accounts (
  id                    uuid primary key default gen_random_uuid(),
  household_id          uuid not null references public.households (id) on delete cascade,
  name                  text not null,
  type                  public.account_type not null,
  currency              public.currency_code not null default 'ARS',
  owner_id              uuid references auth.users (id),
  initial_balance_cents bigint not null default 0,
  color                 text not null default '#0f766e',
  icon                  text not null default 'wallet',
  closing_day           smallint check (closing_day between 1 and 31),
  due_day               smallint check (due_day between 1 and 31),
  archived              boolean not null default false,
  sort_order            int not null default 0,
  created_at            timestamptz not null default now()
);

create index accounts_household_idx on public.accounts (household_id);

-- ---------- Categorías ------------------------------------------------
create table public.categories (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  parent_id    uuid references public.categories (id) on delete set null,
  name         text not null,
  kind         public.category_kind not null,
  icon         text not null default 'sparkles',
  color        text not null default '#6b7280',
  budget_group public.budget_group,
  archived     boolean not null default false,
  sort_order   int not null default 0,
  created_at   timestamptz not null default now()
);

create index categories_household_idx on public.categories (household_id);

-- ---------- Movimientos -----------------------------------------------
create table public.transactions (
  id              uuid primary key default gen_random_uuid(),
  household_id    uuid not null references public.households (id) on delete cascade,
  type            public.transaction_type not null,
  amount_cents    bigint not null check (amount_cents > 0),
  currency        public.currency_code not null default 'ARS',
  occurred_on     date not null default current_date,
  account_id      uuid not null references public.accounts (id),
  to_account_id   uuid references public.accounts (id),
  to_amount_cents bigint check (to_amount_cents > 0),
  category_id     uuid references public.categories (id) on delete set null,
  note            text,
  paid_by         uuid not null references auth.users (id),
  split_mode      public.split_mode not null default 'equal',
  split_custom    jsonb,
  created_by      uuid not null references auth.users (id) default auth.uid(),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint transfer_needs_destination check (
    (type = 'transfer') = (to_account_id is not null)
  ),
  constraint category_only_for_non_transfer check (
    type <> 'transfer' or category_id is null
  )
);

create index transactions_household_date_idx on public.transactions (household_id, occurred_on desc);
create index transactions_category_idx       on public.transactions (category_id);
create index transactions_account_idx        on public.transactions (account_id);
create index transactions_to_account_idx     on public.transactions (to_account_id);
create index transactions_paid_by_idx        on public.transactions (paid_by);

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger transactions_touch before update on public.transactions
  for each row execute function public.touch_updated_at();

-- ---------- Row Level Security ----------------------------------------
alter table public.profiles          enable row level security;
alter table public.households        enable row level security;
alter table public.household_members enable row level security;
alter table public.household_invites enable row level security;
alter table public.accounts          enable row level security;
alter table public.categories        enable row level security;
alter table public.transactions      enable row level security;

-- Perfiles: me veo a mí y a los miembros de mis hogares
create policy "profiles_select" on public.profiles
  for select to authenticated
  using (
    id = (select auth.uid()) or exists (
      select 1 from public.household_members m1
      join public.household_members m2 on m1.household_id = m2.household_id
      where m1.user_id = (select auth.uid()) and m2.user_id = profiles.id
    )
  );

create policy "profiles_update" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Hogares
create policy "households_select" on public.households
  for select to authenticated
  using (public.is_household_member(id));

create policy "households_insert" on public.households
  for insert to authenticated
  with check (created_by = (select auth.uid()));

create policy "households_update" on public.households
  for update to authenticated
  using (public.is_household_member(id))
  with check (public.is_household_member(id));

-- Miembros
create policy "members_select" on public.household_members
  for select to authenticated
  using (public.is_household_member(household_id));

create policy "members_update_self" on public.household_members
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Invitaciones
create policy "invites_select" on public.household_invites
  for select to authenticated
  using (public.is_household_member(household_id));

create policy "invites_insert" on public.household_invites
  for insert to authenticated
  with check (
    public.is_household_member(household_id) and created_by = (select auth.uid())
  );

-- Datos del hogar: acceso total para miembros autenticados
create policy "accounts_all" on public.accounts
  for all to authenticated
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

create policy "categories_all" on public.categories
  for all to authenticated
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

create policy "transactions_all" on public.transactions
  for all to authenticated
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

-- ---------- RPC: crear hogar con categorías y cuentas iniciales --------
create or replace function public.create_household(p_name text default 'Nuestro hogar')
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  hid uuid;
  uid uuid := (select auth.uid());
begin
  if uid is null then raise exception 'No autenticado'; end if;

  insert into public.households (name, created_by)
  values (coalesce(nullif(trim(p_name), ''), 'Nuestro hogar'), uid)
  returning id into hid;

  insert into public.household_members (household_id, user_id, role)
  values (hid, uid, 'owner');

  insert into public.categories (household_id, name, kind, icon, color, budget_group, sort_order) values
    (hid, 'Vivienda', 'expense', 'home', '#0f766e', 'needs', 1),
    (hid, 'Supermercado', 'expense', 'cart', '#16a34a', 'needs', 2),
    (hid, 'Servicios', 'expense', 'zap', '#ca8a04', 'needs', 3),
    (hid, 'Transporte', 'expense', 'bus', '#2563eb', 'needs', 4),
    (hid, 'Auto', 'expense', 'car', '#475569', 'needs', 5),
    (hid, 'Salud', 'expense', 'health', '#dc2626', 'needs', 6),
    (hid, 'Educación', 'expense', 'education', '#7c3aed', 'needs', 7),
    (hid, 'Mascotas', 'expense', 'paw', '#a16207', 'needs', 8),
    (hid, 'Impuestos', 'expense', 'receipt', '#64748b', 'needs', 9),
    (hid, 'Hogar y mantenimiento', 'expense', 'wrench', '#78716c', 'needs', 10),
    (hid, 'Salidas y delivery', 'expense', 'food', '#ea580c', 'wants', 11),
    (hid, 'Suscripciones', 'expense', 'tv', '#db2777', 'wants', 12),
    (hid, 'Ropa', 'expense', 'shirt', '#9333ea', 'wants', 13),
    (hid, 'Viajes', 'expense', 'plane', '#0891b2', 'wants', 14),
    (hid, 'Regalos', 'expense', 'gift', '#e11d48', 'wants', 15),
    (hid, 'Deporte', 'expense', 'gym', '#059669', 'wants', 16),
    (hid, 'Otros', 'expense', 'sparkles', '#6b7280', 'wants', 17),
    (hid, 'Sueldo', 'income', 'briefcase', '#059669', null, 1),
    (hid, 'Ingreso extra', 'income', 'dollar', '#0d9488', null, 2),
    (hid, 'Inversiones', 'income', 'trending', '#2563eb', null, 3);

  insert into public.accounts (household_id, name, type, icon, color, sort_order) values
    (hid, 'Efectivo', 'cash', 'wallet', '#0f766e', 1),
    (hid, 'Banco / Mercado Pago', 'wallet', 'dollar', '#2563eb', 2);

  return hid;
end $$;

revoke all on function public.create_household(text) from public;
grant execute on function public.create_household(text) to authenticated;

-- ---------- RPC: unirse a un hogar con código de invitación ------------
create or replace function public.join_household(p_code text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  inv public.household_invites;
  uid uuid := (select auth.uid());
begin
  if uid is null then raise exception 'No autenticado'; end if;

  select * into inv from public.household_invites
  where code = upper(trim(p_code)) and used_at is null and expires_at > now()
  for update;

  if not found then raise exception 'Código inválido o vencido'; end if;

  insert into public.household_members (household_id, user_id)
  values (inv.household_id, uid)
  on conflict do nothing;

  update public.household_invites
  set used_by = uid, used_at = now()
  where code = inv.code;

  return inv.household_id;
end $$;

revoke all on function public.join_household(text) from public;
grant execute on function public.join_household(text) to authenticated;

-- ---------- Realtime: sincronización entre la pareja -------------------
alter publication supabase_realtime add table public.transactions, public.accounts, public.categories;
